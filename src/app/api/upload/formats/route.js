export function GET() {
  const sample = {
    prompt: 'What is AI?',
    agent_id: 'agent_1',
    response_text: 'Artificial Intelligence is...',
    context: 'AI context',
    reference: 'Reference answer',
    metadata: { task_type: 'QA', difficulty: 'easy' },
  };
  return Response.json({
    supported_formats: ['CSV', 'JSON'],
    required_fields: ['prompt', 'agent_id', 'response_text'],
    optional_fields: ['context', 'reference', 'metadata'],
    examples: {
      csv: {
        headers: 'prompt,agent_id,response_text,context,reference',
        sample_row: '"What is AI?","agent_1","Artificial Intelligence is...","AI context","Reference answer"',
      },
      json: { structure: 'Array of objects or single object', sample },
    },
    limits: {
      max_file_size: '50MB',
      max_responses_per_batch: 10000, // KNOWN BUG (see BUGS.md): not enforced
      supported_mime_types: ['text/csv', 'application/json', 'text/plain'],
    },
  });
}
