// Pure functions for turning dimension scores into final numbers. No database, easy to test.
import { config } from './config.js';

// Weighted average of the dimension results: { coherence: { score, error }, ... }
export function combineScores(results) {
  const scores = {};
  const errors = [];
  let total = 0;
  let totalWeight = 0;

  for (const dimension of config.DIMENSIONS) {
    const result = results[dimension];
    scores[dimension] = result?.score || 0;
    if (!result) {
      errors.push(`${dimension}: Missing result`);
      continue;
    }
    if (result.error) errors.push(`${dimension}: ${result.error}`);
    total += scores[dimension] * config.WEIGHTS[dimension];
    totalWeight += config.WEIGHTS[dimension];
  }

  return { scores, errors, finalScore: totalWeight > 0 ? total / totalWeight : 0 };
}

// A batch is finished only when no response is still waiting or being scored
export const isBatchDone = (progress) => !progress.pending && !progress.queued && !progress.processing;

export const round3 = (value) => parseFloat(value?.toFixed(3)) || 0;
