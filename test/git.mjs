// The one git helper of the tests and the CI steps: no setting of the machine reaches the repositories built here.
import os from 'node:os';
import { spawnSync } from 'node:child_process';

export const GIT_ENV = { PATH: process.env.PATH, HOME: os.tmpdir(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
export const OK_ID = { name: 'test-bot', email: 'test-bot@users.noreply.github.com' };
export const ZERO = '0'.repeat(40);

// Runs git in `cwd` as `id`; returns the output as it is. `extraEnv` adds to the environment, `input` goes to standard input.
export function sh(cwd, args, id = OK_ID, extraEnv = {}, input) {
  const env = { ...GIT_ENV, GIT_AUTHOR_NAME: id.name, GIT_AUTHOR_EMAIL: id.email, GIT_COMMITTER_NAME: id.name, GIT_COMMITTER_EMAIL: id.email, ...extraEnv };
  const r = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args], { cwd, env, encoding: 'utf8', input, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed`);
  return r.stdout;
}
// The same, with the output trimmed.
export const git = (cwd, args, id, extraEnv, input) => sh(cwd, args, id, extraEnv, input).trim();
