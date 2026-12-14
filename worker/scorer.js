// Scores one dimension of one response and reports the result, success or failure.
import { QUEUES } from '../src/lib/config.js';
import { push } from '../src/lib/redis.js';

export async function scoreDimension(dimension, python, task) {
  const report = { task_id: task.task_id, dimension };
  try {
    const { score, details } = await python.score({
      response_id: task.response_id,
      prompt: task.prompt,
      response_text: task.response_text,
      context: task.context || '',
      reference: task.reference || '',
      metadata: task.metadata || {},
    });
    await push(QUEUES.results, { ...report, score, details });
  } catch (error) {
    console.error(`${dimension} failed for task ${task.task_id}: ${error.message}`);
    await push(QUEUES.results, { ...report, score: 0, details: {}, error: error.message });
  }
}
