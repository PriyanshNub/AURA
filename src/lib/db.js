// MongoDB connection and the basic reads and writes.
// Collections: batches (one per upload), responses (one per row), evaluations (one per scored response).
import { MongoClient } from 'mongodb';
import { config } from './config.js';
import { isBatchDone } from './scoring.js';

const cache = (globalThis.auraMongo ??= {});

export function getDb() {
  cache.db ??= (async () => {
    cache.client = new MongoClient(config.MONGODB_URI);
    await cache.client.connect();
    const db = cache.client.db(config.DB_NAME);
    await createIndexes(db);
    return db;
  })().catch((error) => {
    cache.db = undefined; // try again on the next call
    throw error;
  });
  return cache.db;
}

export async function closeDb() {
  await cache.client?.close();
  cache.db = cache.client = undefined;
}

async function createIndexes(db) {
  await Promise.all([
    db.collection('responses').createIndex({ agent_id: 1 }),
    db.collection('responses').createIndex({ batch_id: 1 }),
    db.collection('responses').createIndex({ status: 1 }),
    db.collection('evaluations').createIndex({ response_id: 1 }, { unique: true }),
    db.collection('evaluations').createIndex({ agent_id: 1 }),
    db.collection('evaluations').createIndex({ batch_id: 1 }),
    db.collection('batches').createIndex({ batch_id: 1 }, { unique: true }),
    db.collection('batches').createIndex({ created_at: -1 }),
  ]);
}

export async function findBatch(batchId) {
  return (await getDb()).collection('batches').findOne({ batch_id: batchId });
}

export async function findResponse(responseId) {
  return (await getDb()).collection('responses').findOne({ _id: responseId });
}

export async function setResponseStatus(responseId, status) {
  await (await getDb()).collection('responses').updateOne(
    { _id: responseId },
    { $set: { status, updated_at: new Date() } }
  );
}

export async function setBatchStatus(batchId, status, progress) {
  const update = { status, updated_at: new Date(), ...(progress && { progress }) };
  await (await getDb()).collection('batches').updateOne({ batch_id: batchId }, { $set: update });
}

// Count documents by their "status" field, e.g. { completed: 3, failed: 1, total: 4 }
export async function countByStatus(collection, match, initial) {
  const groups = await (await getDb()).collection(collection)
    .aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }])
    .toArray();
  const counts = { ...initial, total: 0 };
  for (const { _id, count } of groups) {
    counts[_id] = count;
    counts.total += count;
  }
  return counts;
}

export function getBatchProgress(batchId) {
  return countByStatus('responses', { batch_id: batchId }, { pending: 0, queued: 0, processing: 0, completed: 0, failed: 0 });
}

// Call after a response finishes, whether it succeeded or failed
export async function updateBatchProgress(batchId) {
  const progress = await getBatchProgress(batchId);
  await setBatchStatus(batchId, isBatchDone(progress) ? 'completed' : 'processing', progress);
}
