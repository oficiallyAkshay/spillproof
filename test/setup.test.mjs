// `spillproof --setup`: the hook text is filled in one pass, and the hook runs the repository's own hooks beside the old global ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { setup } from '../src/setup.mjs';
import { mk, GIT_ENV } from './helpers.mjs';

const CLI = path.join(ROOT, 'bin', 'spillproof.mjs');
const git = (cwd, args, env) => spawnSync('git', args, { cwd, encoding: 'utf8', env });

test('a node path that holds the words CLI, CHAIN and NODE_BIN still gives a working hook, and the repository hooks and core.hooksPath hooks run', () => {
  const home = mk('setup-words-'); const gcfg = path.join(home, 'gitconfig');
  const genv = { ...GIT_ENV, GIT_CONFIG_GLOBAL: gcfg, HOME: home };
  const odd = path.join(home, 'CLI CHAIN NODE_BIN'); fs.mkdirSync(odd);
  const node = path.join(odd, 'node'); fs.symlinkSync(process.execPath, node);
  const prev = path.join(home, 'prev'); fs.mkdirSync(prev);
  fs.writeFileSync(path.join(prev, 'pre-commit'), '#!/bin/sh\necho x > "$PREV_MARK"\n', { mode: 0o755 });
  git(home, ['config', '--global', 'core.hooksPath', prev], genv);
  const r = setup({ home: path.join(home, '.sp'), node, cli: CLI, env: genv });
  assert.equal(r.ok, true, r.message);
  const text = fs.readFileSync(path.join(home, '.sp', 'hooks', 'pre-commit'), 'utf8');
  assert.ok(text.includes(`node_bin="${node}"`) && text.includes(`cli="${CLI}"`) && text.includes(`chain="${prev}"`), text);
  const d = mk('setup-words-repo-'); git(d, ['init', '-q', '-b', 'main'], genv);
  fs.writeFileSync(path.join(d, '.git', 'hooks', 'pre-commit'), '#!/bin/sh\necho y > "$OWN_MARK"\n', { mode: 0o755 });
  fs.writeFileSync(path.join(d, 'a.txt'), 'x\n'); git(d, ['add', 'a.txt'], genv);
  const marks = { PREV_MARK: path.join(home, 'prev-mark'), OWN_MARK: path.join(home, 'own-mark') };
  const c = git(d, ['commit', '-q', '-m', 'plain', '--author', 'A <a@example.invalid>'], { ...genv, ...marks, GIT_COMMITTER_NAME: 'A', GIT_COMMITTER_EMAIL: 'a@example.invalid' });
  assert.equal(c.status, 0, c.stderr);
  assert.ok(fs.existsSync(marks.OWN_MARK), 'the repository own hook ran');
  assert.ok(fs.existsSync(marks.PREV_MARK), 'the hook of the old core.hooksPath ran');
});

test('setup refuses a hooks path that holds a character the hook text cannot hold', () => {
  const home = mk('setup-bad-'); const gcfg = path.join(home, 'gitconfig');
  const genv = { ...GIT_ENV, GIT_CONFIG_GLOBAL: gcfg, HOME: home };
  const bad = path.join(home, 'a"b'); fs.mkdirSync(bad);
  git(home, ['config', '--global', 'core.hooksPath', bad], genv);
  assert.equal(setup({ home: path.join(home, '.sp'), node: process.execPath, cli: CLI, env: genv }).ok, false);
});
