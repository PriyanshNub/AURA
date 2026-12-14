import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFile } from '../src/lib/parser.js';

const parse = (text, name) => parseFile(Buffer.from(text), name, 'batch-1');

test('reads CSV rows and trims them', async () => {
  const result = await parse('Prompt,agent_id,response_text\n  Hi ,a1, Hello \n', 'x.csv');
  assert.equal(result.success, true);
  assert.equal(result.data[0].prompt, 'Hi');
  assert.equal(result.data[0].response_text, 'Hello');
  assert.equal(result.data[0].status, 'pending');
});

test('keeps good JSON rows and reports bad ones', async () => {
  const rows = [{ prompt: 'p', agent_id: 'a', response_text: 'r' }, { prompt: 'p', agent_id: 'bad id!', response_text: 'r' }];
  const result = await parse(JSON.stringify(rows), 'x.json');
  assert.equal(result.data.length, 1);
  assert.deepEqual(result.parsing_result.errors, ['Row 2: agent_id contains invalid characters']);
});

test('rejects missing columns, wrong file types and empty files', async () => {
  assert.equal((await parse('a,b\n1,2\n', 'x.csv')).error, 'Invalid CSV headers');
  assert.equal((await parse('hi', 'x.pdf')).error, 'Unsupported file type');
  assert.equal((await parse('[]', 'x.json')).error, 'No valid data found');
});
