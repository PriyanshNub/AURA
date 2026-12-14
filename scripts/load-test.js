// Upload many responses and time how long the system takes to score them all.
// Needs the web app and worker running.  Usage: node scripts/load-test.js [responses] [agents] [url]
import { readFileSync } from 'node:fs';

const [total = 1000, agents = 100, url = 'http://localhost:3000'] = process.argv.slice(2);
const samples = JSON.parse(readFileSync(new URL('../tests/fixtures/sample.json', import.meta.url)));
const rows = Array.from({ length: Number(total) }, (_, i) => ({
  ...samples[i % samples.length],
  agent_id: `agent_${i % Number(agents)}`,
}));

const form = new FormData();
form.append('file', new Blob([JSON.stringify(rows)], { type: 'application/json' }), 'load.json');

const start = Date.now();
const upload = await (await fetch(`${url}/api/upload/upload`, { method: 'POST', body: form })).json();
if (!upload.success) throw new Error(upload.error);
const uploadSeconds = (Date.now() - start) / 1000;

let progress;
do {
  await new Promise((resolve) => setTimeout(resolve, 200));
  progress = (await (await fetch(`${url}/api/status/batch/${upload.batch_id}`)).json()).status.progress;
  if (Date.now() - start > 280_000) break;
} while (progress.completed + progress.failed < progress.total);

const seconds = (Date.now() - start) / 1000;
console.log(
  `${progress.completed}/${progress.total} scored (${progress.failed} failed), ${agents} agents, ` +
  `upload ${uploadSeconds.toFixed(1)}s, total ${seconds.toFixed(1)}s, ${Math.round(progress.completed / seconds)} responses/s`
);
