// `spillproof --remove-setup` and scripts/setup-check.mjs (the setup-<mac|linux>-<name> steps of ci).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { setup, removeSetup } from '../src/setup.mjs';
import { mk, GIT_ENV } from './helpers.mjs';
const NAMES = ['first', 'second-machine', 'no-rights', 'no-login', 'own-hooks', 'agent', 'removal'];

const CLI = path.join(ROOT, 'bin', 'spillproof.mjs');
const git = (cwd, args, env) => spawnSync('git', args, { cwd, encoding: 'utf8', env });
const hooksPathOf = (home, env) => git(home, ['config', '--global', '--get', 'core.hooksPath'], env).stdout.trim();

test('remove-setup: the hooks go, core.hooksPath is unset, and the settings file stays', () => {
  const home = mk('rm-clean-'); const env = { ...GIT_ENV, GIT_CONFIG_GLOBAL: path.join(home, 'gitconfig'), HOME: home };
  const sp = path.join(home, '.sp');
  assert.equal(setup({ home: sp, privateListCommand: 'echo word', cli: CLI, env }).ok, true);
  assert.ok(fs.existsSync(path.join(sp, 'hooks', 'pre-push')));
  const r = removeSetup({ home: sp, env });
  assert.equal(r.ok, true, r.message);
  assert.match(r.message, /removed 3 hooks; core\.hooksPath unset/);
  assert.equal(fs.existsSync(path.join(sp, 'hooks')), false);
  assert.equal(hooksPathOf(home, env), '');
  assert.ok(fs.existsSync(path.join(sp, 'config.json')), 'the settings file stays');
  assert.match(removeSetup({ home: sp, env }).message, /nothing to remove/);
});

test('remove-setup: core.hooksPath goes back to the folder it named before setup', () => {
  const home = mk('rm-chain-'); const env = { ...GIT_ENV, GIT_CONFIG_GLOBAL: path.join(home, 'gitconfig'), HOME: home };
  const prev = path.join(home, 'prev'); fs.mkdirSync(prev);
  git(home, ['config', '--global', 'core.hooksPath', prev], env);
  const sp = path.join(home, '.sp');
  assert.equal(setup({ home: sp, cli: CLI, env }).ok, true);
  assert.equal(removeSetup({ home: sp, env }).ok, true);
  assert.equal(hooksPathOf(home, env), prev);
});

test('remove-setup: a hook that is not spillproof\'s stays, and a core.hooksPath set to another folder is not touched', () => {
  const home = mk('rm-own-'); const env = { ...GIT_ENV, GIT_CONFIG_GLOBAL: path.join(home, 'gitconfig'), HOME: home };
  const sp = path.join(home, '.sp'); fs.mkdirSync(path.join(sp, 'hooks'), { recursive: true });
  const own = path.join(sp, 'hooks', 'pre-push'); fs.writeFileSync(own, '#!/bin/sh\nexit 0\n');
  const other = path.join(home, 'other'); fs.mkdirSync(other);
  git(home, ['config', '--global', 'core.hooksPath', other], env);
  const r = removeSetup({ home: sp, env });
  assert.equal(r.ok, true); assert.match(r.message, /pre-push is not spillproof's and stays/);
  assert.ok(fs.existsSync(own));
  assert.equal(hooksPathOf(home, env), other);
});

test('remove-setup: the command line runs it and prints one line', () => {
  const home = mk('rm-cli-'); const gcfg = path.join(home, 'gitconfig');
  const env = { PATH: process.env.PATH, HOME: home, GIT_CONFIG_GLOBAL: gcfg, GIT_CONFIG_NOSYSTEM: '1', SPILLPROOF_NO_ACTIVITY: '1' };
  assert.equal(spawnSync(process.execPath, [CLI, '--setup', '--private-list-command', 'echo word'], { encoding: 'utf8', env }).status, 0);
  const r = spawnSync(process.execPath, [CLI, '--remove-setup'], { encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^spillproof: removed 3 hooks; core\.hooksPath unset; the settings file stays\n$/);
});

test('setup-check: a name that is not one of the seven exits 2', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'setup-check.mjs'), 'mac', 'nonsense'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
});

test('setup-check: the removal step passes on this machine with the package packed from this checkout', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'setup-check.mjs'), process.platform === 'darwin' ? 'mac' : 'linux', 'removal'], { cwd: ROOT, encoding: 'utf8', timeout: 150000, env: { PATH: process.env.PATH, HOME: mk('sc-home-') } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /setup-(mac|linux)-removal: PASS/);
});

test('ci: each of the 14 setup steps is named setup-<mac|linux>-<name> in its own step, on the system it names', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  for (const [system, runner] of [['mac', 'macos-'], ['linux', 'ubuntu-']]) {
    const job = new RegExp(`^ {2}setup-${system}:\\n([^]*?)(?=^ {2}\\S)`, 'm').exec(ci);
    assert.ok(job, `ci has a setup-${system} job`);
    assert.match(job[1], new RegExp(`runs-on: ${runner}`));
    for (const n of NAMES) assert.match(job[1], new RegExp(`- name: setup-${system}-${n}\\n\\s+run: node scripts/setup-check\\.mjs ${system} ${n}\\n`));
    assert.equal((job[1].match(/- name: setup-/g) || []).length, NAMES.length);
  }
  assert.match(ci, /needs: \[[^\]]*\bsetup-mac\b[^\]]*\bsetup-linux\b/);
});
