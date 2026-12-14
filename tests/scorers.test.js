// Each scorer must keep returning the results recorded in fixtures/scorer-golden.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const cases = JSON.parse(readFileSync(new URL('./fixtures/scorer-golden.json', import.meta.url)));
const script = new URL('../scorers/run.py', import.meta.url).pathname;

// Send several responses to one process, the same way the worker does
function run(dimension, inputs) {
  const process_ = spawnSync(process.env.PYTHON_PATH || 'python3', [decodeURIComponent(script), dimension], {
    input: inputs.map((input) => JSON.stringify(input) + '\n').join(''),
    encoding: 'utf8',
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1', PYTHONHASHSEED: '0' },
  });
  return process_.stdout.trim().split('\n').map((line) => {
    const result = JSON.parse(line);
    delete result.details.processing_time;
    return result;
  });
}

for (const dimension of ['instruction', 'hallucination', 'assumption', 'coherence', 'accuracy']) {
  test(`${dimension} scores every recorded case in one process`, () => {
    const recorded = cases.filter((c) => c.dimension === dimension);
    const results = run(dimension, recorded.map((c) => c.input));
    assert.deepEqual(results, recorded.map((c) => c.output));
  });
}

test('accuracy compares the response with the reference', () => {
  const reference = 'Paris is the capital of France.';
  const [same, unrelated] = run('accuracy', [
    { response_text: reference, reference },
    { response_text: 'Bananas are yellow.', reference },
  ]);

  assert.equal(same.score, 1);
  assert.ok(unrelated.score < 0.2);
});

const score = (dimension, input) => run(dimension, [input])[0];

test('bullet points on separate lines are all counted', () => {
  const result = score('instruction', { prompt: 'List fruits in bullet points', response_text: '- apple\n- mango\n- banana' });
  assert.equal(result.details.format_details.bullets, 3);
});

test('word limits: range, upper limit and lower limit', () => {
  const length = (prompt, words) => score('instruction', { prompt, response_text: 'word '.repeat(words) }).details.word_count_score;

  assert.equal(length('Answer between 5 and 10 words', 7), 1);
  assert.equal(length('Explain DNS in 100 words or less', 40), 1);
  assert.equal(length('Use no more than 10 words', 20), 0);
  assert.equal(length('Write at least 20 words', 10), 0.5);
});

test('transition words must be whole words', () => {
  const result = score('coherence', { response_text: 'It took seconds to load. Then firstbank replied to us.' });
  assert.equal(result.details.transition_count, 0);
});

test('a claim is checked even without a full stop, ignoring punctuation', () => {
  const result = score('hallucination', { response_text: 'Paris is in France', context: 'France, Paris, is in Europe.' });
  assert.equal(result.details.claims_count, 1);
  assert.equal(result.score, 1);
});

test('claims with no context get a neutral score', () => {
  assert.equal(score('hallucination', { response_text: 'Water is wet.' }).score, 0.7);
});
