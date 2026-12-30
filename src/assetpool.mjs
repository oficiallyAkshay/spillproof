// Reads release files several at a time. The audit is synchronous, so `readMany` blocks until a helper process (assetpool-run.mjs) has read
// every job, at most `limit` at once, each job in its own process (download, then checkAsset). Results come back in the order of the jobs.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const MAX_PARALLEL = 4;
const RUN = path.join(path.dirname(fileURLToPath(import.meta.url)), 'assetpool-run.mjs');

// jobs: [{ where, name, endpoint }] -> [{ download: bool, sha, findings, unreadable }]
export function readMany(jobs, { extraToml = '', env = process.env, limit = MAX_PARALLEL } = {}) {
  const keep = ['PATH', 'HOME', 'TMPDIR', 'GH_TOKEN', 'GITHUB_TOKEN', 'GH_HOST', 'GH_CONFIG_DIR', 'XDG_CONFIG_HOME', 'SPILLPROOF_GITLEAKS', 'SPILLPROOF_LIMIT'];
  const e = Object.fromEntries(keep.filter((k) => env[k] !== undefined).map((k) => [k, env[k]]));
  const r = spawnSync(process.execPath, [RUN], { env: e, input: JSON.stringify({ jobs, extraToml, limit: Math.min(MAX_PARALLEL, Math.max(1, limit)) }), encoding: 'utf8', maxBuffer: 1 << 28 });
  try { const out = JSON.parse(r.stdout); if (Array.isArray(out) && out.length === jobs.length) return out; } catch { /* below */ }
  return jobs.map(() => ({ download: false, sha: null, findings: [], unreadable: ['the helper that reads release files did not answer'] }));
}
