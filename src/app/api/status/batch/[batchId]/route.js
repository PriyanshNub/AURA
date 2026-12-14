import { findBatch, getBatchProgress } from '../../../../../lib/db.js';
import { fail, route } from '../../../../../lib/http.js';
import { getQueueStats } from '../../../../../lib/redis.js';

export const GET = route('Failed to fetch batch status', async (request, { batchId }) => {
  const batch = await findBatch(batchId);
  if (!batch) return fail(404, 'Batch not found');

  const progress = await getBatchProgress(batchId);
  const { total, completed, processing, failed } = progress;
  const pending = progress.pending + progress.queued; // both are still waiting
  const { queue_length, active_workers } = await getQueueStats();
  const remaining = pending + processing;

  return Response.json({
    success: true,
    batch_id: batchId,
    status: {
      current_status: batch.status,
      progress: {
        total, completed, processing, pending, failed,
        completion_percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      },
      timing: {
        created_at: batch.created_at,
        updated_at: batch.updated_at,
        estimated_completion_minutes: remaining > 0 && active_workers > 0 ? Math.ceil(remaining / active_workers) : null,
        started_processing: processing > 0 || completed > 0,
      },
      queue_info: { position_in_queue: queue_length, active_workers },
    },
  });
});
