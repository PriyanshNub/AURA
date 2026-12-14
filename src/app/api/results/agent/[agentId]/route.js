import { fail, query, route } from '../../../../../lib/http.js';
import { agentStats } from '../../../../../lib/results.js';

export const GET = route('Failed to fetch agent results', async (request, { agentId }) => {
  const stats = await agentStats(agentId, query(request).batch_id);
  if (!stats) return fail(404, 'No evaluations found for this agent');
  return Response.json({ success: true, agent_id: agentId, ...stats });
});
