// `spillproof --setup [--private-list-command <command>]`: one command that puts the pre-commit, commit-msg and pre-push hooks in
// every repository of this machine, through git's global core.hooksPath. A hook that was there stays: the new hook runs it after its
// own check. The private list command is saved in this machine's settings file (mode 600), never in a repository.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './selfcheck.mjs';

const HOOKS = ['pre-commit', 'commit-msg', 'pre-push'];
const TEMPLATE = path.join(ROOT, 'hooks', 'spillproof-hook');
const MARK = 'spillproof hook, written by';

export function setup({ home, privateListCommand, privateSources = [], cli = path.join(ROOT, 'bin', 'spillproof.mjs'), node = process.execPath, env = process.env }) {
  if (!home) return { ok: false, message: 'no home folder: set SPILLPROOF_HOME or HOME' };
  if ([cli, node].some((p) => /["$`\\\n]/.test(p))) return { ok: false, message: 'the install path holds a quote, $, ` or \\: move the install and try again' };
  const dir = path.join(home, 'hooks');
  const get = spawnSync('git', ['config', '--global', '--get', 'core.hooksPath'], { encoding: 'utf8', env });
  let before = get.status === 0 ? get.stdout.trim().replace(/^~(?=\/)/, env.HOME || '~') : '';
  // A hooks folder that is gone (a test's temporary home, a removed install) is not chained: it would only hide that the hooks were lost.
  if (before && (path.resolve(before) === path.resolve(dir) || !fs.existsSync(before))) before = '';
  if (/["$`\\\n]/.test(before)) return { ok: false, message: 'the hooks folder core.hooksPath names holds a quote, $, ` or \\: fix that path and try again' };
  const kept = [];
  fs.mkdirSync(dir, { recursive: true });
  const text = fs.readFileSync(TEMPLATE, 'utf8').replace(/@NODE_BIN@|@CLI@|@CHAIN@/g, (m) => ({ '@NODE_BIN@': node, '@CLI@': cli, '@CHAIN@': before })[m]);
  for (const h of HOOKS) {
    const f = path.join(dir, h);
    if (fs.existsSync(f) && !fs.readFileSync(f, 'utf8').includes(MARK)) { kept.push(h); continue; }
    fs.writeFileSync(f, text, { mode: 0o755 }); fs.chmodSync(f, 0o755);
  }
  if (kept.length) return { ok: false, message: `a hook that is not spillproof's is already in ${kept.join(', ')} of the hooks folder: nothing changed` };
  if (privateListCommand || privateSources.length) {
    const file = path.join(home, 'config.json');
    let cfg = {}; try { cfg = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* none yet */ }
    if (privateListCommand) cfg.privateListCommand = privateListCommand;
    if (privateSources.length) cfg.privateSources = privateSources;
    fs.writeFileSync(file, `${JSON.stringify(cfg, null, 2)}\n`, { mode: 0o600 }); fs.chmodSync(file, 0o600);
  }
  const set = spawnSync('git', ['config', '--global', 'core.hooksPath', dir], { encoding: 'utf8', env });
  if (set.status !== 0) return { ok: false, message: 'git would not set core.hooksPath' };
  return { ok: true, message: `hooks installed for every repository of this machine${before ? ' (the hooks of the folder core.hooksPath named before still run after them)' : ''}; private list ${privateListCommand || privateSources.length ? 'saved on this machine' : 'not set'}` };
}
