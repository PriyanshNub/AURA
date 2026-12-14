import { findBatch } from '../../../../../lib/db.js';
import { fail, query, route } from '../../../../../lib/http.js';
import { batchResults } from '../../../../../lib/results.js';

export const GET = route('Failed to fetch results', async (request, { batchId }) => {
  const batch = await findBatch(batchId);
  if (!batch) return fail(404, 'Batch not found');

  const { status, created_at, total_responses } = batch;
  return Response.json({
    success: true,
    batch_id: batchId,
    ...(await batchResults(batchId, query(request))),
    batch_info: { status, created_at, total_responses },
  });
});
