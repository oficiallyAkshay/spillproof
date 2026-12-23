import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runGate } from '../src/gate.mjs';
import { checkIdentities } from '../src/identity.mjs';
import { readBlobs } from '../src/files.mjs';
import { sh, candidate, gateOpts, CLEAN, mk } from './helpers.mjs';

// The gate must read the history a push sends, and fail when it cannot read it.
const BAD = { name: 'Some Body', email: 'some.body@example.invalid' };
const gate = (dir) => runGate(dir, gateOpts({ skipSelfCheck: true }));
const rev = (dir, r) => sh(dir, ['rev-parse', r]).trim();
// Removes one loose object, so that every later read of it fails.
const dropObject = (dir, oid) => fs.rmSync(path.join(dir, '.git', 'objects', oid.slice(0, 2), oid.slice(2)));
const unreadable = (res, file) => res.findings.some((f) => f.rule === 'history-unreadable' && f.file === file && f.line === 0);

test('history read: a clean repository with several commits passes', () => {
  const dir = candidate([CLEAN]);
  fs.writeFileSync(path.join(dir, 'docs', 'more.md'), 'more\n');
  sh(dir, ['add', 'docs/more.md']); sh(dir, ['commit', '-q', '-m', 'more']);
  sh(dir, ['commit', '-q', '--allow-empty', '-m', 'empty']);
  const res = gate(dir);
  assert.deepEqual(res.findings, []);
  assert.equal(res.pass, true);
});

test('history read: a repository with no commits yet passes', () => {
  const dir = candidate([CLEAN], { git: false });
  sh(dir, ['init', '-q', '-b', 'main']);
  const res = gate(dir);
  assert.deepEqual(res.findings, []);
  assert.equal(res.pass, true);
});

test('history read: a commit hidden behind a clean local replacement is still read', () => {
  const dir = candidate([CLEAN]);
  sh(dir, ['commit', '-q', '--allow-empty', '-m', 'bad'], BAD);
  const bad = rev(dir, 'HEAD');
  const clean = sh(dir, ['commit-tree', `${bad}^{tree}`, '-p', 'HEAD~1', '-m', 'bad']).trim();
  sh(dir, ['replace', bad, clean]);
  const res = gate(dir);
  assert.ok(res.findings.some((f) => f.rule === 'identity' && f.file === `commit:${bad.slice(0, 8)}`), JSON.stringify(res.findings));
  assert.equal(res.pass, false);
});

test('history read: a co-author line after a 0x1E byte in a message is checked', () => {
  const dir = candidate([CLEAN]);
  sh(dir, ['commit', '-q', '--allow-empty', '-m', 'x\n\n\x1e\nCo-Authored-By: Other <other@example.invalid>']);
  const res = gate(dir);
  assert.ok(res.findings.some((f) => f.rule === 'identity-trailer' && f.file === `commit:${rev(dir, 'HEAD').slice(0, 8)}`), JSON.stringify(res.findings));
  assert.equal(res.pass, false);
});

test('history read: a commit log that cannot be read fails the gate and the identity check', () => {
  const dir = candidate([CLEAN]);
  sh(dir, ['commit', '-q', '--allow-empty', '-m', 'second']);
  dropObject(dir, rev(dir, 'HEAD~1'));
  const res = gate(dir);
  assert.ok(unreadable(res, 'history-log'), JSON.stringify(res.findings));
  assert.ok(unreadable(res, 'identity-log'), JSON.stringify(res.findings));
  assert.equal(res.pass, false);
  assert.deepEqual(checkIdentities(dir).findings, [{ rule: 'history-unreadable', file: 'identity-log', line: 0 }]);
});

test('history read: a commit whose tree cannot be read fails the gate', () => {
  const dir = candidate([CLEAN]);
  const first = rev(dir, 'HEAD');
  fs.writeFileSync(path.join(dir, 'docs', 'more.md'), 'more\n');
  sh(dir, ['add', 'docs/more.md']); sh(dir, ['commit', '-q', '-m', 'more']);
  dropObject(dir, rev(dir, `${first}^{tree}`));
  const res = gate(dir);
  assert.ok(unreadable(res, `commit:${first.slice(0, 8)}`), JSON.stringify(res.findings));
  assert.equal(res.pass, false);
});

test('history read: a file only history holds that cannot be read fails the gate', () => {
  const dir = candidate([CLEAN]);
  fs.writeFileSync(path.join(dir, 'docs', 'gone.md'), 'gone\n');
  sh(dir, ['add', 'docs/gone.md']); sh(dir, ['commit', '-q', '-m', 'add']);
  const added = rev(dir, 'HEAD');
  const blob = rev(dir, 'HEAD:docs/gone.md');
  sh(dir, ['rm', '-q', 'docs/gone.md']); sh(dir, ['commit', '-q', '-m', 'drop']);
  dropObject(dir, blob);
  const res = gate(dir);
  assert.ok(unreadable(res, `history:${added.slice(0, 8)}:docs/gone.md`), JSON.stringify(res.findings));
  assert.equal(res.pass, false);
});

test('history read: an annotated tag that cannot be read fails the gate', () => {
  const dir = candidate([CLEAN]);
  sh(dir, ['tag', '-a', 'v1', '-m', 'release']);
  const tag = rev(dir, 'refs/tags/v1');
  dropObject(dir, tag);
  const res = gate(dir);
  assert.ok(res.findings.some((f) => f.rule === 'history-unreadable' && f.file.startsWith('tag')), JSON.stringify(res.findings));
  assert.equal(res.pass, false);
});

test('history read: one blob that cannot be read among readable ones is a finding for that file only', () => {
  const dir = candidate([CLEAN]);
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), 'a\n'); fs.writeFileSync(path.join(dir, 'docs', 'b.md'), 'b\n'); fs.writeFileSync(path.join(dir, 'docs', 'c.md'), Buffer.from([1, 0, 2]));
  sh(dir, ['add', 'docs']); sh(dir, ['commit', '-q', '-m', 'add']);
  const added = rev(dir, 'HEAD').slice(0, 8);
  const b = rev(dir, 'HEAD:docs/b.md');
  sh(dir, ['rm', '-q', 'docs/a.md', 'docs/b.md', 'docs/c.md']); sh(dir, ['commit', '-q', '-m', 'drop']);
  dropObject(dir, b);
  const blobs = readBlobs(dir, [rev(dir, `${added}:docs/a.md`), b, rev(dir, 'HEAD^{tree}'), rev(dir, `${added}:docs/c.md`)]);
  assert.deepEqual([...blobs.values()].map((v) => v && v.toString('hex')), ['610a', null, null, '010002']);
  const res = gate(dir);
  assert.deepEqual(res.findings.filter((f) => f.file.startsWith('history:')).map((f) => `${f.rule} ${f.file}`).sort(),
    [`binary-file history:${added}:docs/c.md`, `history-unreadable history:${added}:docs/b.md`]);
});

test('history read: the gate starts no more git processes than the history has commits', () => {
  const N = 12;
  const dir = candidate([CLEAN]);
  for (let i = 2; i <= N; i++) {
    fs.writeFileSync(path.join(dir, 'docs', `a${i}.md`), `a${i}\n`); fs.writeFileSync(path.join(dir, 'docs', `b${i}.md`), `b${i}\n`);
    sh(dir, ['add', 'docs']); sh(dir, ['commit', '-q', '-m', `c${i}`]);
  }
  sh(dir, ['tag', '-a', 'v1', '-m', 'release']);
  assert.equal(sh(dir, ['rev-list', '--count', '--all']).trim(), String(N));
  // A git on PATH that logs each call the gate makes (every one passes -C <dir> -c core.hooksPath=/dev/null), then runs the real git.
  const bin = mk('git-bin-'); const log = path.join(bin, 'calls.log');
  const real = spawnSync('/bin/sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim();
  fs.writeFileSync(path.join(bin, 'git'), `#!/bin/sh\n[ "$4" = core.hooksPath=/dev/null ] && echo "$7" >> '${log}'\nexec '${real}' "$@"\n`, { mode: 0o755 });
  const PATH = process.env.PATH;
  process.env.PATH = `${bin}:${PATH}`;
  let res;
  try { res = gate(dir); } finally { process.env.PATH = PATH; }
  assert.deepEqual(res.findings, []);
  const calls = fs.readFileSync(log, 'utf8').trim().split('\n');
  assert.ok(calls.length <= N, `${calls.length} git processes: ${calls.join(' ')}`);
});
