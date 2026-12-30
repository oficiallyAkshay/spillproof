// Helper of assetpool.mjs: reads {jobs, extraToml, limit} on stdin, runs each job in a child process (job mode, below), prints the results.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkAsset, MAX_ASSET } from './asset.mjs';

const self = fileURLToPath(import.meta.url);
const fail = (why) => ({ download: false, sha: null, findings: [], unreadable: [why] });

if (process.argv[2] === 'job') {
  const { job, extraToml } = JSON.parse(fs.readFileSync(0, 'utf8'));
  const b = spawnSync('gh', ['api', '-H', 'Accept: application/octet-stream', job.endpoint], { maxBuffer: MAX_ASSET + 1024, timeout: 900000 });
  let out;
  if (b.error || b.status !== 0 || !b.stdout || !b.stdout.length) out = { download: false, sha: null, findings: [], unreadable: [`release file ${job.where} could not be downloaded`] };
  else { const r = checkAsset(job.where, job.name, b.stdout, process.env, extraToml); out = { download: true, sha: crypto.createHash('sha256').update(b.stdout).digest('hex'), ...r }; }
  process.stdout.write(JSON.stringify(out));
} else {
  const { jobs, extraToml, limit } = JSON.parse(fs.readFileSync(0, 'utf8'));
  const results = new Array(jobs.length);
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await new Promise((resolve) => {
        const c = spawn(process.execPath, [self, 'job'], { env: process.env, stdio: ['pipe', 'pipe', 'ignore'] });
        const chunks = [];
        c.stdout.on('data', (d) => chunks.push(d));
        c.on('error', () => resolve(fail(`release file ${jobs[i].where} could not be read`)));
        c.on('close', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { resolve(fail(`release file ${jobs[i].where} could not be read`)); } });
        c.stdin.on('error', () => {});
        c.stdin.end(JSON.stringify({ job: jobs[i], extraToml }));
      });
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, worker));
  process.stdout.write(JSON.stringify(results));
}
