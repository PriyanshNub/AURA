import { test } from 'node:test';
import assert from 'node:assert/strict';
import { combineScores, isBatchDone } from '../src/lib/scoring.js';

const all = (score) => Object.fromEntries(
  ['instruction', 'hallucination', 'assumption', 'coherence', 'accuracy'].map((d) => [d, { score }])
);

test('equal scores give the same final score', () => {
  assert.ok(Math.abs(combineScores(all(0.8)).finalScore - 0.8) < 1e-9);
});

test('dimensions are weighted', () => {
  const results = { ...all(0), hallucination: { score: 1 } };
  assert.ok(Math.abs(combineScores(results).finalScore - 0.25) < 1e-9);
});

test('a failed scorer counts as 0 and is reported', () => {
  const results = { ...all(1), coherence: { score: 0, error: 'boom' } };
  const { finalScore, errors } = combineScores(results);
  assert.ok(Math.abs(finalScore - 0.85) < 1e-9);
  assert.deepEqual(errors, ['coherence: boom']);
});

test('a batch is not done while responses are still queued', () => {
  assert.equal(isBatchDone({ pending: 0, queued: 3, processing: 0, completed: 5 }), false);
  assert.equal(isBatchDone({ pending: 0, queued: 0, processing: 0, completed: 7, failed: 1 }), true);
});
