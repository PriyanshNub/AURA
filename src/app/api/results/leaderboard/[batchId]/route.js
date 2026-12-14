import { findBatch } from '../../../../../lib/db.js';
import { fail, route } from '../../../../../lib/http.js';
import { leaderboard } from '../../../../../lib/results.js';

export const GET = route('Failed to fetch leaderboard', async (request, { batchId }) => {
  if (!(await findBatch(batchId))) return fail(404, 'Batch not found');

  const agents = await leaderboard(batchId);
  return Response.json({
    success: true,
    batch_id: batchId,
    leaderboard: agents,
    summary: {
      total_agents: agents.length,
      best_agent: agents[0]?.agent_id || null,
      best_score: agents[0]?.final_score || 0,
      average_score: agents.reduce((sum, a) => sum + a.final_score, 0) / agents.length || 0,
    },
  });
});
