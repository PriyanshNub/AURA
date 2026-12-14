// Times one score two ways: starting Python for every job, or keeping one process running.
// Needs only Node and Python.  Usage: node scripts/benchmark-scorers.js
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from '../src/lib/config.js';
import { createScorer } from '../worker/pythonScorer.js';

const [sample] = JSON.parse(readFileSync(new URL('../tests/fixtures/sample.json', import.meta.url)));
const cwd = fileURLToPath(new URL('../scorers', import.meta.url));

async function averageMs(times, job) {
  const start = performance.now();
  for (let i = 0; i < times; i++) await job();
  return (performance.now() - start) / times;
}

for (const dimension of config.DIMENSIONS) {
  const fresh = await averageMs(50, () =>
    spawnSync(config.PYTHON_PATH, ['run.py', dimension], { cwd, input: JSON.stringify(sample) + '\n' })
  );
  const python = createScorer(dimension);
  await python.score(sample); // first call includes starting the process
  const reused = await averageMs(2000, () => python.score(sample));
  python.stop();

  console.log(
    `${dimension.padEnd(14)} new process: ${fresh.toFixed(1)}ms   ` +
    `running process: ${reused.toFixed(3)}ms   ${Math.round(fresh / reused)}x faster`
  );
}
