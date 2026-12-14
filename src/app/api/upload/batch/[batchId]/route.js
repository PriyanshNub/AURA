import { cancelBatch } from '../../../../../lib/batches.js';
import { findBatch } from '../../../../../lib/db.js';
import { fail, route } from '../../../../../lib/http.js';

// Cancel a batch
export const DELETE = route('Failed to cancel batch', async (request, { batchId }) => {
  if (!(await findBatch(batchId))) return fail(404, 'Batch not found');
  await cancelBatch(batchId);
  return Response.json({ success: true, message: `Batch ${batchId} cancelled successfully` });
});
