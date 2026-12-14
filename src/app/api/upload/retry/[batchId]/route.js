import { retryFailed } from '../../../../../lib/batches.js';
import { findBatch } from '../../../../../lib/db.js';
import { fail, route } from '../../../../../lib/http.js';

export const POST = route('Retry failed', async (request, { batchId }) => {
  if (!(await findBatch(batchId))) return fail(404, 'Batch not found');
  const { limit } = await request.json().catch(() => ({}));
  return Response.json({ success: true, batch_id: batchId, retry_summary: await retryFailed(batchId, limit) });
});
