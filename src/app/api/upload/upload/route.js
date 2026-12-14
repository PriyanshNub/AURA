import { randomUUID } from 'node:crypto';
import { createBatch } from '../../../../lib/batches.js';
import { fail, route } from '../../../../lib/http.js';
import { parseFile } from '../../../../lib/parser.js';
import { readUpload } from '../../../../lib/upload.js';

// Upload a file: parse it, store it, queue one task per row
export const POST = route('Upload processing failed', async (request) => {
  const { file, buffer, error } = await readUpload(request);
  if (error) return error;

  const batchId = randomUUID();
  const parsed = await parseFile(buffer, file.name, batchId);
  if (!parsed.success) return fail(400, parsed.error, parsed.details);

  await createBatch(parsed.batch_summary, parsed.data);

  const { agent_count, agents, has_context, has_reference } = parsed.batch_summary;
  return Response.json({
    success: true,
    batch_id: batchId,
    summary: {
      filename: file.name,
      total_responses: parsed.data.length,
      agents: agent_count,
      agent_distribution: agents,
      has_context,
      has_reference,
      processing_status: 'queued',
    },
    parsing_result: parsed.parsing_result,
  });
});
