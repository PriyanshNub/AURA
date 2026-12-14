import { findResponse, getDb } from '../../../../../lib/db.js';
import { fail, route } from '../../../../../lib/http.js';

export const GET = route('Failed to fetch response status', async (request, { responseId }) => {
  const response = await findResponse(responseId);
  if (!response) return fail(404, 'Response not found');

  const evaluation = response.status === 'completed'
    ? await (await getDb()).collection('evaluations').findOne({ response_id: responseId })
    : null;
  const { status, batch_id, agent_id, created_at, updated_at } = response;

  return Response.json({
    success: true,
    response_id: responseId,
    status: { current_status: status, batch_id, agent_id, created_at, updated_at, has_evaluation: evaluation !== null },
    evaluation: evaluation && {
      scores: evaluation.scores,
      final_score: evaluation.final_score,
      processing_time_ms: evaluation.processing_time_ms,
      processed_at: evaluation.processed_at,
      errors: evaluation.processing_errors || [],
    },
  });
});
