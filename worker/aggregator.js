// Fan-in: collect the five scores of a task, combine them and save the evaluation.
import { config } from '../src/lib/config.js';
import { getDb, setResponseStatus, updateBatchProgress } from '../src/lib/db.js';
import { deletePartialScores, getPartialScores, savePartialScore } from '../src/lib/redis.js';
import { combineScores } from '../src/lib/scoring.js';

const TASK_TIMEOUT_MS = 5 * 60 * 1000;
let lastResultAt = 0;

export async function collect(result, tracked, workerId) {
  const { task_id, dimension, score, details, error } = result;
  lastResultAt = Date.now();
  const reported = await savePartialScore(task_id, dimension, { score, details, error: error || null });
  if (reported < config.DIMENSIONS.length) return;

  const entry = tracked.get(task_id);
  if (!entry) return console.warn(`Results for unknown task ${task_id} (timed out, or the worker restarted)`);
  await finalize(task_id, entry, tracked, workerId);
}

async function finalize(taskId, { task, startTime }, tracked, workerId) {
  try {
    const { scores, errors, finalScore } = combineScores(await getPartialScores(taskId));
    const db = await getDb();
    // replaceOne + upsert: scoring a response again overwrites its evaluation instead of failing
    await db.collection('evaluations').replaceOne({ response_id: task.response_id }, {
      response_id: task.response_id,
      batch_id: task.batch_id,
      agent_id: task.agent_id,
      scores,
      final_score: finalScore,
      processing_errors: errors,
      processing_time_ms: Date.now() - startTime,
      processed_at: new Date(),
      processed_by: workerId,
      task_id: taskId,
      created_at: new Date(),
    }, { upsert: true });
    await setResponseStatus(task.response_id, 'completed');
    await updateBatchProgress(task.batch_id);
    tracked.delete(taskId);
    await deletePartialScores(taskId);
  } catch (error) {
    console.error(`Could not finalize task ${taskId}:`, error);
    tracked.delete(taskId);
    await setResponseStatus(task.response_id, 'failed');
    await updateBatchProgress(task.batch_id);
  }
}

// Give up on tasks that never got all five scores. A task may just be waiting its turn,
// so we only give up once no results at all have arrived for a while.
export async function failTimedOutTasks(tracked) {
  for (const [taskId, { task, startTime }] of tracked) {
    if (Date.now() - Math.max(startTime, lastResultAt) <= TASK_TIMEOUT_MS) continue;
    console.warn(`Task ${taskId} timed out`);
    await setResponseStatus(task.response_id, 'failed');
    await updateBatchProgress(task.batch_id);
    tracked.delete(taskId);
    await deletePartialScores(taskId);
  }
}
