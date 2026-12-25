// --ci mode: screens the commits a pull request or a push adds, by the general rules only. Every leak here is synthetic.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, sh, GIT_ENV, OK_ID } from './helpers.mjs';

const BIN = path.join(ROOT, 'bin', 'spillproof.mjs');
const write = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
const commit = (dir, msg) => { sh(dir, ['add', '-A', '-f'], OK_ID); sh(dir, ['commit', '-q', '-m', msg], OK_ID); };
const rev = (dir) => sh(dir, ['rev-parse', 'HEAD']).trim();
const run = (dir, args, env = {}) => {
  const e = { ...GIT_ENV, HOME: mk('home-'), ...env };
  for (const k of ['SPILLPROOF_WORDLIST', 'SPILLPROOF_HOME', 'SPILLPROOF_PRIVATE_LIST', 'SPILLPROOF_CONFIG']) if (!(k in env)) delete e[k];
  return spawnSync('node', [BIN, '--ci', ...args], { cwd: dir, env: e, encoding: 'utf8' });
};
function repo() {
  const dir = mk('ci-'); sh(dir, ['init', '-q', '-b', 'main']);
  write(dir, 'README.md', '# project\n'); commit(dir, 'first');
  return dir;
}

test('a clean pull request passes with no private list', () => {
  const d = repo(); const base = rev(d);
  write(d, 'src/a.mjs', 'export const a = 1;\n'); commit(d, 'add a');
  const r = run(d, ['--base', base]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /1 new commit scanned, clean/);
});

test('a planted fake key is refused with its rule, file and line, and the key is never printed', () => {
  const d = repo(); const base = rev(d);
  write(d, 'src/cloud.mjs', "export const k = 'AKIA" + "Q7ZXKD4MWPLN3RTB';\n"); commit(d, 'add');
  const r = run(d, ['--base', base]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /refused: aws-access-token x1/);
  assert.match(r.stderr, /ci:   at aws-access-token history:[0-9a-f]{8}:src\/cloud\.mjs:1$/m);
  assert.ok(!(r.stdout + r.stderr).includes('Q7ZXKD4MWPLN3RTB'));
});

test('a key committed before the base is not read again', () => {
  const d = repo();
  write(d, 'src/cloud.mjs', "export const k = 'AKIA" + "Q7ZXKD4MWPLN3RTB';\n"); commit(d, 'old');
  const base = rev(d);
  write(d, 'src/b.mjs', 'export const b = 2;\n'); commit(d, 'add b');
  assert.equal(run(d, ['--base', base]).status, 0);
});

test('a private list, hashes or settings file is refused at start, by flag or by environment', () => {
  const d = repo(); const base = rev(d);
  for (const args of [['--wordlist', 'x'], ['--hashes', 'x'], ['--config', 'x']]) {
    const r = run(d, ['--base', base, ...args]); assert.equal(r.status, 2); assert.match(r.stderr, /general rules only/);
  }
  for (const v of ['SPILLPROOF_WORDLIST', 'SPILLPROOF_HOME', 'SPILLPROOF_PRIVATE_LIST', 'SPILLPROOF_CONFIG']) {
    const r = run(d, ['--base', base], { [v]: '/nonexistent' }); assert.equal(r.status, 2, v); assert.match(r.stderr, /general rules only/);
  }
});

test('a base that is not a full commit id is a usage fault', () => {
  const d = repo();
  assert.equal(run(d, ['--base', 'main']).status, 2);
});
