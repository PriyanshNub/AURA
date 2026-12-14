// Fan-out: one task from the main queue becomes one job per scoring dimension.
import { config, QUEUES } from '../src/lib/config.js';
import { setResponseStatus, updateBatchProgress } from '../src/lib/db.js';
import { push } from '../src/lib/redis.js';

export async function distribute(task, tracked) {
  try {
    await setResponseStatus(task.response_id, 'processing');
    tracked.set(task.task_id, { task, startTime: Date.now() });
    for (const dimension of config.DIMENSIONS) {
      await push(QUEUES.dimension(dimension), task);
    }
  } catch (error) {
    console.error(`Could not distribute task ${task.task_id}:`, error.message);
    tracked.delete(task.task_id);

    const retryCount = task.retry_count + 1;
    if (retryCount <= config.MAX_RETRIES) {
      await setResponseStatus(task.response_id, 'queued');
      await push(QUEUES.main, { ...task, retry_count: retryCount });
    } else {
      await setResponseStatus(task.response_id, 'failed');
      await updateBatchProgress(task.batch_id);
    }
  }
}
