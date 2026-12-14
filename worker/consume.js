// The loop every consumer shares: take a job from a Redis list, handle it, repeat.
import { pop, removeWorker, setWorkerStatus } from '../src/lib/redis.js';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Handles one job at a time. To do more at once, start more consumers on the same queue.
 * Returns { stop() }, which waits for the current job to finish.
 */
export function consume({ queue, handle, workerId }) {
  let running = true;
  let lastHeartbeat = 0;
  let lastStatus;

  // Write when the status changes, and otherwise every 5 seconds to keep the key alive
  async function heartbeat(status) {
    if (!workerId || (status === lastStatus && Date.now() - lastHeartbeat < 5000)) return;
    lastStatus = status;
    lastHeartbeat = Date.now();
    await setWorkerStatus(workerId, status);
  }

  async function loop() {
    while (running) {
      try {
        const job = await pop(queue);
        if (!job) {
          await heartbeat('idle');
          await sleep(100);
          continue;
        }
        await heartbeat('processing');
        await handle(job);
      } catch (error) {
        console.error(`Error handling a job from ${queue}:`, error);
        await sleep(5000);
      }
    }
  }

  const finished = loop();
  return {
    async stop() {
      running = false;
      await finished;
      if (workerId) await removeWorker(workerId);
    },
  };
}
