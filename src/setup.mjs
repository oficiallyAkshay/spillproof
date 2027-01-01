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

// `spillproof --remove-setup`: takes out what `setup` put in. The three hooks of this machine's hooks folder go (a file that is not
// spillproof's stays), and git's global core.hooksPath goes back to the folder it named before setup, or is unset. The settings file
// (the private list command) stays: it is the person's own text.
export function removeSetup({ home, env = process.env }) {
  if (!home) return { ok: false, message: 'no home folder: set SPILLPROOF_HOME or HOME' };
  const dir = path.join(home, 'hooks');
  let chain = '';
  const removed = []; const kept = [];
  for (const h of HOOKS) {
    const f = path.join(dir, h);
    if (!fs.existsSync(f)) continue;
    const text = fs.readFileSync(f, 'utf8');
    if (!text.includes(MARK)) { kept.push(h); continue; }
    const m = /^chain="([^"]*)"$/m.exec(text);
    if (m && m[1]) chain = m[1];
    fs.rmSync(f); removed.push(h);
  }
  const get = spawnSync('git', ['config', '--global', '--get', 'core.hooksPath'], { encoding: 'utf8', env });
  const current = get.status === 0 ? get.stdout.trim().replace(/^~(?=\/)/, env.HOME || '~') : '';
  let path_ = 'left as it was';
  if (current && path.resolve(current) === path.resolve(dir)) {
    const back = chain && fs.existsSync(chain)
      ? spawnSync('git', ['config', '--global', 'core.hooksPath', chain], { encoding: 'utf8', env })
      : spawnSync('git', ['config', '--global', '--unset', 'core.hooksPath'], { encoding: 'utf8', env });
    if (back.status !== 0) return { ok: false, message: 'git would not change core.hooksPath back' };
    path_ = chain && fs.existsSync(chain) ? 'set back to the folder it named before setup' : 'unset';
  }
  try { fs.rmdirSync(dir); } catch { /* other files stay */ }
  if (!removed.length && !kept.length && path_ === 'left as it was') return { ok: true, message: 'nothing to remove: no spillproof hooks on this machine' };
  return { ok: true, message: `removed ${removed.length} hook${removed.length === 1 ? '' : 's'}; core.hooksPath ${path_}${kept.length ? `; ${kept.join(', ')} is not spillproof's and stays` : ''}; the settings file stays` };
}
