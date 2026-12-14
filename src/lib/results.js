// Read side: the queries behind the results pages.
import { config } from './config.js';
import { getDb } from './db.js';
import { round3 } from './scoring.js';

const averages = Object.fromEntries(config.DIMENSIONS.map((d) => [`avg_${d}`, { $avg: `$scores.${d}` }]));
const roundedScores = (group) => Object.fromEntries(config.DIMENSIONS.map((d) => [d, round3(group[`avg_${d}`])]));

// One page of evaluations, each joined with the response it scored
export async function batchResults(batchId, { page = 1, limit = 100, sort_by = 'final_score', sort_order = 'desc', agent_id }) {
  const db = await getDb();
  const match = { batch_id: batchId, ...(agent_id && { agent_id }) };
  // KNOWN BUG (see BUGS.md): the default sorts on "scores.final_score", which does not exist
  const sortField = sort_by === 'created_at' ? 'created_at' : `scores.${sort_by}`;

  const results = await db.collection('evaluations').aggregate([
    { $match: match },
    { $lookup: { from: 'responses', localField: 'response_id', foreignField: '_id', as: 'response' } },
    { $unwind: '$response' },
    { $sort: { [sortField]: sort_order === 'asc' ? 1 : -1 } },
    { $skip: (parseInt(page) - 1) * parseInt(limit) },
    { $limit: parseInt(limit) },
    {
      $project: {
        response_id: 1, agent_id: 1, scores: 1, final_score: 1,
        processing_errors: 1, processing_time_ms: 1, processed_at: 1,
        prompt: '$response.prompt', response_text: '$response.response_text',
        context: '$response.context', reference: '$response.reference',
      },
    },
  ]).toArray();

  const total = await db.collection('evaluations').countDocuments(match);
  return {
    results,
    pagination: {
      current_page: parseInt(page),
      total_pages: Math.ceil(total / parseInt(limit)),
      total_results: total,
      results_per_page: parseInt(limit),
    },
  };
}

// Agents of a batch, best first
export async function leaderboard(batchId) {
  const agents = await (await getDb()).collection('evaluations').aggregate([
    { $match: { batch_id: batchId } },
    { $group: { _id: '$agent_id', ...averages, total_responses: { $sum: 1 } } },
    {
      $addFields: {
        final_score: { $add: config.DIMENSIONS.map((d) => ({ $multiply: [`$avg_${d}`, config.WEIGHTS[d]] })) },
      },
    },
    { $sort: { final_score: -1 } },
  ]).toArray();

  return agents.map((agent, index) => ({
    rank: index + 1,
    agent_id: agent._id,
    scores: roundedScores(agent),
    final_score: round3(agent.final_score),
    total_responses: agent.total_responses,
  }));
}

export async function agentStats(agentId, batchId) {
  const all = await (await getDb()).collection('evaluations').find({ agent_id: agentId }).toArray();
  if (all.length === 0) return null;

  const filtered = batchId ? all.filter((e) => e.batch_id === batchId) : all;
  const statistics = { total_responses: filtered.length, average_scores: {}, score_distribution: {} };
  const bins = [[0, 0.2], [0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1.01]];

  for (const dimension of config.DIMENSIONS) {
    const scores = filtered.map((e) => e.scores[dimension] || 0);
    statistics.average_scores[dimension] = scores.reduce((sum, s) => sum + s, 0) / scores.length;
    statistics.score_distribution[dimension] = Object.fromEntries(
      bins.map(([low, high]) => [
        `${low.toFixed(1)}-${Math.min(high, 1).toFixed(1)}`,
        scores.filter((s) => s >= low && s < high).length,
      ])
    );
  }

  const byDate = {};
  filtered.forEach((e) => {
    const date = e.processed_at.toISOString().split('T')[0];
    (byDate[date] ??= []).push(e.final_score);
  });
  statistics.performance_over_time = Object.entries(byDate)
    .map(([date, scores]) => ({
      date,
      average_score: scores.reduce((sum, s) => sum + s, 0) / scores.length,
      response_count: scores.length,
    }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  return {
    statistics,
    recent_evaluations: filtered.sort((a, b) => b.processed_at - a.processed_at).slice(0, 10),
  };
}

export async function compareAgents(agentIds, batchId) {
  const groups = await (await getDb()).collection('evaluations').aggregate([
    { $match: { agent_id: { $in: agentIds }, ...(batchId && { batch_id: batchId }) } },
    {
      $group: {
        _id: '$agent_id', ...averages,
        avg_final_score: { $avg: '$final_score' },
        total_responses: { $sum: 1 },
        best_score: { $max: '$final_score' },
        worst_score: { $min: '$final_score' },
      },
    },
  ]).toArray();

  const comparison = groups
    .map((agent) => ({
      agent_id: agent._id,
      scores: roundedScores(agent),
      final_score: round3(agent.avg_final_score),
      total_responses: agent.total_responses,
      best_score: round3(agent.best_score),
      worst_score: round3(agent.worst_score),
    }))
    .sort((a, b) => b.final_score - a.final_score);

  const leaders = config.DIMENSIONS.map((d) => [
    d,
    comparison.reduce((best, agent) => (agent.scores[d] > (best?.scores[d] || 0) ? agent : best), null)?.agent_id || null,
  ]);

  return {
    comparison,
    insights: {
      best_performer: comparison[0]?.agent_id || null,
      biggest_gap: comparison.length > 1 ? round3(comparison[0].final_score - comparison.at(-1).final_score) : 0,
      dimension_leaders: Object.fromEntries(leaders),
    },
  };
}

export async function batchAnalytics(batchId) {
  const evaluations = await (await getDb()).collection('evaluations').find({ batch_id: batchId }).toArray();
  if (evaluations.length === 0) return null;

  const dimensionStats = {};
  for (const dimension of [...config.DIMENSIONS, 'final_score']) {
    const scores = evaluations
      .map((e) => (dimension === 'final_score' ? e.final_score : e.scores[dimension]) || 0)
      .filter((s) => s > 0)
      .sort((a, b) => a - b);
    if (scores.length === 0) continue;
    const mean = scores.reduce((sum, s) => sum + s, 0) / scores.length;
    dimensionStats[dimension] = {
      mean,
      median: scores[Math.floor(scores.length / 2)],
      min: scores[0],
      max: scores.at(-1),
      std_dev: Math.sqrt(scores.reduce((sum, s) => sum + (s - mean) ** 2, 0) / scores.length),
    };
  }

  const errors = evaluations.filter((e) => e.processing_errors?.length).length;
  const totalTime = evaluations.reduce((sum, e) => sum + (e.processing_time_ms || 0), 0);
  return {
    overview: {
      total_evaluations: evaluations.length,
      success_rate: (((evaluations.length - errors) / evaluations.length) * 100).toFixed(1) + '%',
      avg_processing_time_ms: Math.round(totalTime / evaluations.length),
      errors,
    },
    dimension_statistics: dimensionStats,
  };
}

export function toCsv(evaluations) {
  const headers = [
    'response_id', 'agent_id', ...config.DIMENSIONS.map((d) => `${d}_score`),
    'final_score', 'processing_time_ms', 'processed_at', 'has_errors',
  ];
  const rows = evaluations.map((e) => [
    e.response_id,
    e.agent_id,
    ...config.DIMENSIONS.map((d) => e.scores[d] || 0),
    e.final_score || 0,
    e.processing_time_ms || 0,
    e.processed_at?.toISOString() || '',
    e.processing_errors?.length > 0 ? 'Yes' : 'No',
  ]);
  return [headers, ...rows].map((row) => row.join(',')).join('\n');
}
