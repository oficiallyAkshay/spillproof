// Where things are, read once for every host (the commit hook, the push check, the session hook, the gate and the audit):
// the home folder, the settings file and its load order, and the remote address of a repository with the account in it.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

// The name of the variable that sets the home folder, for a host that must tell whether it is set.
export const HOME_VAR = 'SPILLPROOF_HOME';

// The private home folder: SPILLPROOF_HOME, else ~/.spillproof, else none.
export const homeOf = (env = process.env) => env[HOME_VAR] || (env.HOME ? path.join(env.HOME, '.spillproof') : null);

// The settings file, in one load order: the file named by a flag, else SPILLPROOF_CONFIG, else <home>/config.json when it exists.
// { file, named } with file null when there is none; a named file is never skipped for being absent.
export function settingsFile(flag, env = process.env) {
  const file = flag || env.SPILLPROOF_CONFIG || null;
  if (file) return { file, named: true };
  const home = homeOf(env);
  const cand = home && path.join(home, 'config.json');
  return { file: cand && fs.existsSync(cand) ? cand : null, named: false };
}

// The address of a remote of a repository (its push address with `push`), or null. The one place that asks git for it.
export function remoteUrl(dir, remote = 'origin', { push = false } = {}) {
  const r = spawnSync('git', ['-C', dir || '.', 'remote', 'get-url', ...(push ? ['--push'] : []), remote], { encoding: 'utf8' });
  return r.status === 0 && r.stdout.trim() ? r.stdout.trim() : null;
}

// A GitHub address (https, ssh, git or scp form) as { owner, name }, or null. The host must be exactly github.com:
// github.com.example.net and notgithub.com are other hosts.
const GITHUB = /^(?:git@github\.com:|(?:ssh|https?|git):\/\/(?:[^@/]*@)?github\.com(?::\d+)?\/)([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/;
export function githubRepo(url) {
  const m = GITHUB.exec(String(url || '').trim());
  return m ? { owner: m[1], name: m[2] } : null;
}
export const ownerOf = (url) => githubRepo(url)?.owner ?? null;
export const ownerOfDir = (dir) => ownerOf(remoteUrl(dir));
