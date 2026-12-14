import { fail, query, route } from '../../../../lib/http.js';
import { compareAgents } from '../../../../lib/results.js';

export const GET = route('Failed to compare agents', async (request) => {
  const { agent_ids, batch_id = null } = query(request);
  if (!agent_ids) return fail(400, 'agent_ids parameter is required');
  const ids = agent_ids.split(',');
  if (ids.length > 10) return fail(400, 'Maximum 10 agents can be compared at once');

  const result = await compareAgents(ids, batch_id);
  return Response.json({
    success: true,
    ...result,
    metadata: {
      compared_agents: ids.length,
      batch_filter: batch_id,
      total_responses: result.comparison.reduce((sum, a) => sum + a.total_responses, 0),
    },
  });
});
