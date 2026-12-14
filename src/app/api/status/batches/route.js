import { getBatchProgress, getDb } from '../../../../lib/db.js';
import { query, route } from '../../../../lib/http.js';

// All batches, newest first
export const GET = route('Failed to fetch batches status', async (request) => {
  const { status, limit = 50, page = 1 } = query(request);
  const filter = status ? { status } : {};
  const collection = (await getDb()).collection('batches');

  const batches = await collection
    .find(filter)
    .sort({ created_at: -1 })
    .skip((parseInt(page) - 1) * parseInt(limit))
    .limit(parseInt(limit))
    .toArray();

  const rows = await Promise.all(batches.map(async (batch) => {
    const { completed, total } = await getBatchProgress(batch.batch_id);
    const { batch_id, status, created_at, updated_at, total_responses, agent_count } = batch;
    return {
      batch_id, status, created_at, updated_at, total_responses, agent_count,
      progress: { completed, total, completion_percentage: total > 0 ? Math.round((completed / total) * 100) : 0 },
    };
  }));
  const totalCount = await collection.countDocuments(filter);

  return Response.json({
    success: true,
    batches: rows,
    pagination: {
      current_page: parseInt(page),
      total_pages: Math.ceil(totalCount / parseInt(limit)),
      total_batches: totalCount,
      batches_per_page: parseInt(limit),
    },
  });
});
