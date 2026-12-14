// Keeps one Python scorer process running and talks to it line by line: JSON in, JSON out.
// Starting Python costs far more than scoring, so we start it once and reuse it.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { config } from '../src/lib/config.js';

const SCORERS_DIR = fileURLToPath(new URL('../scorers', import.meta.url));
const TIMEOUT_MS = 120_000;

// score() handles one request at a time: wait for it before calling it again
export function createScorer(dimension) {
  let child = null;
  let pending = null; // { resolve, reject } of the request being scored

  function start() {
    child = spawn(config.PYTHON_PATH, ['run.py', dimension], {
      cwd: SCORERS_DIR,
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
      stdio: ['pipe', 'pipe', 'inherit'], // Python errors go straight to the worker's log
      detached: true, // so Ctrl+C reaches only Node, which lets running jobs finish
    });
    createInterface({ input: child.stdout }).on('line', (line) => pending?.resolve(JSON.parse(line)));
    child.stdin.on('error', () => {}); // the "close" handler reports the failure
    child.on('error', (error) => console.error(`Could not start ${dimension} scorer:`, error.message));
    child.on('close', () => {
      child = null; // the next request starts a new process
      pending?.reject(new Error(`${dimension} scorer process stopped`));
    });
  }

  return {
    async score(input) {
      if (!child) start();
      const timer = setTimeout(() => child?.kill(), TIMEOUT_MS);
      try {
        const result = await new Promise((resolve, reject) => {
          pending = { resolve, reject };
          child.stdin.write(JSON.stringify(input) + '\n');
        });
        if (result.error) throw new Error(result.error);
        return result;
      } finally {
        clearTimeout(timer);
        pending = null;
      }
    },
    stop() {
      child?.stdin.end(); // Python exits when its input closes
    },
  };
}
