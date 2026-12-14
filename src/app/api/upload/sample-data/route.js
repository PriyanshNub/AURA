import { randomUUID } from 'node:crypto';
import { createBatch } from '../../../../lib/batches.js';
import { fail, route } from '../../../../lib/http.js';
import { summarizeBatch, toResponseDocs } from '../../../../lib/parser.js';
import { sampleRows } from '../../../../lib/sample.js';

export const POST = route('Failed to generate sample data', async (request) => {
  const { count = 10, agents = 3 } = await request.json().catch(() => ({}));
  if (count > 100) return fail(400, 'Sample data count cannot exceed 100');

  const rows = sampleRows(count, agents);
  const batchId = randomUUID();
  await createBatch(summarizeBatch({ data: rows }, batchId), toResponseDocs(rows, batchId));

  return Response.json({
    success: true,
    batch_id: batchId,
    summary: { total_responses: rows.length, agents, processing_status: 'queued' },
    message: 'Sample data generated and queued for processing',
  });
});
