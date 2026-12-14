import { findBatch } from '../../../../../lib/db.js';
import { fail, route } from '../../../../../lib/http.js';
import { batchAnalytics } from '../../../../../lib/results.js';

export const GET = route('Failed to fetch analytics', async (request, { batchId }) => {
  const batch = await findBatch(batchId);
  if (!batch) return fail(404, 'Batch not found');

  const analytics = await batchAnalytics(batchId);
  const { status, created_at, total_responses } = batch;
  return Response.json({
    success: true,
    batch_id: batchId,
    analytics: analytics
      ? { ...analytics, batch_info: { created_at, status, total_responses } }
      : { message: 'No evaluations found for this batch' },
  });
});
