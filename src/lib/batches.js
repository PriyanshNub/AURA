// Creating a batch and putting its responses on the queue.
import { randomUUID } from 'node:crypto';
import { QUEUES } from './config.js';
import { getDb, setBatchStatus, setResponseStatus } from './db.js';
import { push } from './redis.js';

function toTask(response) {
  const { _id, batch_id, agent_id, prompt, response_text, context, reference, metadata } = response;
  return { response_id: _id, batch_id, agent_id, prompt, response_text, context, reference, metadata };
}

export async function createBatch(summary, responses) {
  const db = await getDb();
  const now = new Date();
  await db.collection('batches').insertOne({ ...summary, created_at: now, updated_at: now });
  await db.collection('responses').insertMany(responses);
  await enqueueBatch(summary.batch_id, responses);
}

async function enqueueBatch(batchId, responses) {
  try {
    // Write the statuses BEFORE pushing: once a task is on the queue, only the worker may change them
    await (await getDb()).collection('responses').updateMany(
      { batch_id: batchId },
      { $set: { status: 'queued', updated_at: new Date() } }
    );
    await setBatchStatus(batchId, 'processing', {
      total: responses.length, queued: responses.length, processing: 0, completed: 0, failed: 0,
    });
    for (const response of responses) {
      await push(QUEUES.main, { ...toTask(response), task_id: randomUUID(), retry_count: 0 });
    }
  } catch (error) {
    await setBatchStatus(batchId, 'failed');
    throw error;
  }
}

export async function retryFailed(batchId, limit = 100) {
  const failed = await (await getDb()).collection('responses')
    .find({ batch_id: batchId, status: 'failed' })
    .limit(limit)
    .toArray();

  if (failed.length > 0) await setBatchStatus(batchId, 'processing');
  for (const response of failed) {
    await setResponseStatus(response._id, 'queued');
    await push(QUEUES.main, { ...toTask(response), task_id: randomUUID(), retry_count: 0 });
  }
  return { success: true, retried: failed.length, total_failed: failed.length };
}

export async function cancelBatch(batchId) {
  await setBatchStatus(batchId, 'cancelled');
  // KNOWN BUG (see BUGS.md): tasks already on the queue are still processed
  await (await getDb()).collection('responses').updateMany(
    { batch_id: batchId, status: { $in: ['pending', 'queued'] } },
    { $set: { status: 'cancelled', updated_at: new Date() } }
  );
}
