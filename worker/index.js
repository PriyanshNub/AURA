// The background worker. Run it next to the web app with: npm run worker
//
//   main queue -> distributor -> 5 dimension queues -> scorers (Python) -> results queue -> aggregator -> MongoDB
import { execFileSync } from 'node:child_process';
import { config, QUEUES } from '../src/lib/config.js';
import { closeDb, getDb } from '../src/lib/db.js';
import { closeRedis, getRedis } from '../src/lib/redis.js';
import { failTimedOutTasks, collect } from './aggregator.js';
import { consume } from './consume.js';
import { distribute } from './distributor.js';
import { createScorer } from './pythonScorer.js';
import { scoreDimension } from './scorer.js';

// Fail at startup, not on the first task, if something is missing
execFileSync(config.PYTHON_PATH, ['--version']);
await getDb();
await getRedis();

const tracked = new Map(); // task_id -> { task, startTime } for tasks being scored
const started = Date.now();
const masterId = `master_${started}`;

const consumers = [
  consume({ queue: QUEUES.main, workerId: masterId, handle: (task) => distribute(task, tracked) }),
  consume({ queue: QUEUES.results, handle: (result) => collect(result, tracked, masterId) }),
];

// Each scorer is a consumer with its own Python process, so this also limits how many run at once
const scorers = [];
for (const dimension of config.DIMENSIONS) {
  for (let i = 1; i <= config.SCORERS_PER_DIMENSION; i++) {
    const python = createScorer(dimension);
    scorers.push(python);
    consumers.push(consume({
      queue: QUEUES.dimension(dimension),
      workerId: `${dimension}_worker_${started}_${i}`,
      handle: (task) => scoreDimension(dimension, python, task),
    }));
  }
}

const timeoutCheck = setInterval(() => failTimedOutTasks(tracked).catch(console.error), 60_000);
console.log(`Worker started: ${scorers.length} scorer processes, using ${config.PYTHON_PATH}`);

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  console.log('Stopping worker...');
  clearInterval(timeoutCheck);
  await Promise.all(consumers.map((consumer) => consumer.stop()));
  scorers.forEach((python) => python.stop());
  await closeRedis();
  await closeDb();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
