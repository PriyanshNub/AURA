import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toCsv } from '../src/lib/results.js';

test('CSV export writes a header and one row per evaluation', () => {
  const evaluation = {
    response_id: 'r1',
    agent_id: 'agent_a',
    scores: { instruction: 1, hallucination: 0.5, assumption: 0, coherence: 0.7, accuracy: 0.9 },
    final_score: 0.62,
    processing_time_ms: 120,
    processed_at: new Date('2026-01-02T03:04:05Z'),
    processing_errors: [],
  };
  const [header, row] = toCsv([evaluation]).split('\n');

  assert.ok(header.startsWith('response_id,agent_id,instruction_score'));
  assert.equal(row, 'r1,agent_a,1,0.5,0,0.7,0.9,0.62,120,2026-01-02T03:04:05.000Z,No');
});
