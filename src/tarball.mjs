// Which files would ship: asked of npm itself (`npm pack --dry-run --json`), not guessed by a copy of its rules.
// Scripts are never run, the cache and logs live in a throwaway directory, and the candidate is never modified.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { cleanEnv } from './env.mjs';

// Returns { shipped, mode, issues }.
export function packList(dir) {
  let pkg;
  try { pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')); } catch { return { shipped: [], mode: 'no-package', issues: [] }; }
  const issues = [];
  if (!Array.isArray(pkg.files)) issues.push({ rule: 'tarball-no-files-field', file: 'package.json', line: 0 });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-npm-'));
  try {
    const env = { ...cleanEnv(), HOME: tmp, npm_config_cache: path.join(tmp, 'cache'), npm_config_update_notifier: 'false', npm_config_audit: 'false', npm_config_fund: 'false', npm_config_logs_max: '0', npm_config_userconfig: path.join(tmp, 'npmrc'), npm_config_globalconfig: path.join(tmp, 'npmrc-global') };
    const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: dir, env, encoding: 'utf8', maxBuffer: 1 << 28 });
    let shipped = null;
    if (r.status === 0) {
      try { const j = JSON.parse(r.stdout); shipped = j[0].files.map((f) => String(f.path).replace(/^\.\//, '')); } catch { shipped = null; }
    }
    if (!shipped) { issues.push({ rule: 'tarball-pack-error', file: 'package.json', line: 0 }); return { shipped: [], mode: 'npm-pack-failed', issues }; }
    return { shipped: [...new Set(shipped)].sort(), mode: 'npm-pack', issues };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
