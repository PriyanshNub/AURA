import { countByStatus, getDb } from '../../../../lib/db.js';
import { route } from '../../../../lib/http.js';
import { getQueueStats, pingRedis } from '../../../../lib/redis.js';

export const dynamic = 'force-dynamic';

export const GET = route('Failed to fetch system status', async () => {
  const database = await getDb().then(() => true, () => false);
  const redis = await pingRedis();
  const initial = { processing: 0, completed: 0, failed: 0, pending: 0 };
  const queue = await getQueueStats();
  const checks = { database, redis, queue_accessible: true };

  return Response.json({
    success: true,
    system_status: {
      overall_health: Object.values(checks).every(Boolean) ? 'healthy' : 'degraded',
      health_checks: checks,
      uptime_seconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    statistics: {
      batches: await countByStatus('batches', {}, initial),
      responses: await countByStatus('responses', {}, initial),
      queue: { pending_tasks: queue.queue_length, active_workers: queue.active_workers },
    },
    performance: { memory_usage: process.memoryUsage(), cpu_usage: process.cpuUsage() },
  });
});
