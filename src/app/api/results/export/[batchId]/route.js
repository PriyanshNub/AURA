import { findBatch, getDb } from '../../../../../lib/db.js';
import { fail, query, route } from '../../../../../lib/http.js';
import { toCsv } from '../../../../../lib/results.js';

export const GET = route('Failed to export results', async (request, { batchId }) => {
  if (!(await findBatch(batchId))) return fail(404, 'Batch not found');

  const { format = 'csv' } = query(request);
  if (format !== 'csv' && format !== 'json') {
    return fail(400, 'Unsupported export format', 'Supported formats: csv, json');
  }
  const evaluations = await (await getDb()).collection('evaluations').find({ batch_id: batchId }).toArray();
  const body = format === 'csv'
    ? toCsv(evaluations)
    : JSON.stringify({ batch_id: batchId, exported_at: new Date().toISOString(), results: evaluations });

  return new Response(body, {
    headers: {
      'Content-Type': format === 'csv' ? 'text/csv' : 'application/json',
      'Content-Disposition': `attachment; filename="evaluation_results_${batchId}.${format}"`,
    },
  });
});
