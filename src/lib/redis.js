// Redis holds the job queues (lists), partial scores (hashes) and worker heartbeats (keys with a TTL).
import { createClient } from 'redis';
import { config, QUEUES } from './config.js';

// Kept on globalThis so Next.js hot reload does not open a new connection every time
const cache = (globalThis.auraRedis ??= {});

export function getRedis() {
  cache.client ??= (async () => {
    const client = createClient({
      socket: { host: config.REDIS_HOST, port: config.REDIS_PORT },
      password: config.REDIS_PASSWORD,
    });
    client.on('error', (error) => console.error('Redis error:', error.message));
    await client.connect();
    return client;
  })();
  return cache.client;
}

export async function closeRedis() {
  if (cache.client) await (await cache.client).quit();
  cache.client = undefined;
}

// ---- Queues: push on the right, pop from the left (first in, first out) ----

export async function push(queue, job) {
  return (await getRedis()).rPush(queue, JSON.stringify(job));
}

export async function pop(queue) {
  const job = await (await getRedis()).lPop(queue);
  return job ? JSON.parse(job) : null;
}

// ---- Partial scores: one hash per task, one field per dimension ----

const partialKey = (taskId) => `task:${taskId}:results`;

export async function savePartialScore(taskId, dimension, result) {
  const redis = await getRedis();
  await redis.hSet(partialKey(taskId), dimension, JSON.stringify(result));
  await redis.expire(partialKey(taskId), 3600);
  return redis.hLen(partialKey(taskId)); // how many dimensions have reported
}

export async function getPartialScores(taskId) {
  const hash = await (await getRedis()).hGetAll(partialKey(taskId));
  return Object.fromEntries(Object.entries(hash).map(([dimension, json]) => [dimension, JSON.parse(json)]));
}

export async function deletePartialScores(taskId) {
  return (await getRedis()).del(partialKey(taskId));
}

// ---- Worker heartbeats: the key disappears if a worker stops refreshing it ----

export async function setWorkerStatus(workerId, status) {
  const value = JSON.stringify({ status, last_updated: new Date().toISOString() });
  return (await getRedis()).set(`worker:${workerId}:status`, value, { EX: 60 });
}

export async function removeWorker(workerId) {
  return (await getRedis()).del(`worker:${workerId}:status`);
}

export async function getWorkerStatuses() {
  const redis = await getRedis();
  const keys = await redis.keys('worker:*:status');
  if (keys.length === 0) return {};
  const values = await redis.mGet(keys);
  return Object.fromEntries(keys.map((key, i) => [key.split(':')[1], values[i] ? JSON.parse(values[i]) : null]));
}

export async function getQueueStats() {
  const redis = await getRedis();
  return {
    queue_length: await redis.lLen(QUEUES.main),
    active_workers: Object.keys(await getWorkerStatuses()).length,
  };
}

export async function pingRedis() {
  try {
    return (await (await getRedis()).ping()) === 'PONG';
  } catch {
    return false;
  }
}
