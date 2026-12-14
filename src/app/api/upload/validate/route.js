import { randomUUID } from 'node:crypto';
import { fail, route } from '../../../../lib/http.js';
import { parseFile } from '../../../../lib/parser.js';
import { readUpload } from '../../../../lib/upload.js';

// Same checks as upload, but nothing is stored
export const POST = route('File validation failed', async (request) => {
  const { file, buffer, error } = await readUpload(request);
  if (error) return error;

  const parsed = await parseFile(buffer, file.name, 'validation_' + randomUUID());
  if (!parsed.success) return fail(400, parsed.error, parsed.details);

  const { stats, errors, warnings } = parsed.parsing_result;
  return Response.json({
    success: true,
    validation: {
      filename: file.name,
      file_size: file.size,
      total_rows: stats.total_rows,
      valid_rows: stats.valid_rows,
      errors,
      warnings,
      preview: parsed.data.slice(0, 3),
      agent_distribution: parsed.batch_summary.agents,
      estimated_processing_time: Math.ceil(parsed.data.length / 10), // rough estimate
    },
  });
});
