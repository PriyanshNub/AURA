import { route } from '../../../../lib/http.js';
import { getQueueStats, getWorkerStatuses } from '../../../../lib/redis.js';

export const dynamic = 'force-dynamic';

export const GET = route('Failed to fetch workers status', async () => {
  const workers = Object.entries(await getWorkerStatuses()).map(([worker_id, value]) => ({
    worker_id,
    status: value?.status || 'unknown',
    last_updated: value?.last_updated || null,
    is_active: Boolean(value) && Date.now() - new Date(value.last_updated) < 120_000,
  }));
  const active = workers.filter((w) => w.is_active);
  const { queue_length } = await getQueueStats();

  return Response.json({
    success: true,
    workers,
    summary: {
      total: workers.length,
      active: active.length,
      idle: active.filter((w) => w.status === 'idle').length,
      processing: active.filter((w) => w.status === 'processing').length,
      offline: workers.length - active.length,
    },
    queue_info: {
      pending_tasks: queue_length,
      estimated_processing_time: active.length > 0 ? Math.ceil(queue_length / active.length) : null,
    },
  });
});
