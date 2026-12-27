// The same leaks, put into real past pushes: the last commits of this repository's own history are pushed again (a clone, a bare
// remote that holds the commit before them), and a planted commit goes on top. The refusal must name the planted kind at the place
// of its way, and the same real push with a plain value must pass, so a leak is found among real work.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { runPush } from '../src/push.mjs';
import { mk, sh, GIT_ENV, OK_ID } from './helpers.mjs';
import { KINDS, WAYS, WORD } from './matrix.mjs';

const REAL = 6;
const count = (dir) => { const r = spawnSync('git', ['-C', dir, 'rev-list', '--max-count', String(REAL + 1), 'HEAD'], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim().split('\n').filter(Boolean) : []; };
// The public repository is a one-commit snapshot, so a push to main has no past commits to push again. Then the past commits are made
// from the files of this repository, a few at a time, in the order of their names: a test never skips for want of history.
function history() {
  if (count(ROOT).length >= 3) return ROOT;
  const dir = mk('rp-hist-');
  const files = sh(ROOT, ['ls-files', '-z']).split('\0').filter(Boolean).sort();
  sh(dir, ['init', '-q', '-b', 'main']);
  const per = Math.ceil(files.length / (REAL + 1));
  for (let i = 0; i < files.length; i += per) {
    for (const f of files.slice(i, i + per)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(dir, f)); }
    sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', '-m', `past work ${i / per + 1}`]);
  }
  return dir;
}
const SOURCE = history();
const commits = () => count(SOURCE);

function replayWorld() {
  const base = mk('rp-'); const remote = path.join(base, 'remote.git'); const work = path.join(base, 'work');
  const list = path.join(base, 'list'); fs.writeFileSync(list, `${WORD}\n`);
  const shas = commits(); const bottom = shas[shas.length - 1];
  sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  sh(base, ['clone', '-q', '--no-local', SOURCE, work]);
  sh(work, ['switch', '-q', '-c', 'replay', shas[0]]);
  sh(work, ['push', '-q', remote, `${bottom}:refs/heads/main`]);
  const who = (f) => [...new Set(sh(work, ['log', '--format=' + f, `${bottom}..${shas[0]}`]).trim().split('\n').filter(Boolean))];
  const trailers = [...sh(work, ['log', '--format=%B', `${bottom}..${shas[0]}`]).matchAll(/^co-authored-by:\s*(.*?)\s*<([^>]*)>/gim)];
  // the real authors of the real commits are the ones the push may carry
  return { work, remote, list, shas, who: { allowedNames: [OK_ID.name, ...who('%an'), ...who('%cn'), ...trailers.map((m) => m[1])], allowedEmails: [OK_ID.email, ...who('%ae'), ...who('%ce'), ...trailers.map((m) => m[2])] } };
}
const push = (w, sha) => runPush({ dir: w.work, lines: `refs/heads/replay ${sha} refs/heads/replay ${'0'.repeat(40)}\n`, remote: 'origin', url: w.remote, opts: { findingsDir: mk('rp-f-'), privateListCommand: `cat ${w.list}`, ...w.who }, env: { ...GIT_ENV, PATH: process.env.PATH } });

const CARRIERS = ['new-line', 'commit-message', 'archive-zip'];
const KIND_SET = ['private-word', 'aws-key', 'phone', 'database-file'];

test('the real commits alone, pushed again, pass (so a refusal below is the plant)', () => {
  const w = replayWorld();
  const r = push(w, w.shas[0]);
  assert.deepEqual(r.findings, []);
  assert.ok(r.pass);
});

for (const way of CARRIERS) for (const kind of KIND_SET) {
  const k = KINDS[kind]; const spec = WAYS[way];
  if ((k.file && spec.kinds === 'text') || (!k.file && spec.kinds === 'file')) continue;
  test(`replay: ${kind} planted by ${way} on top of real past commits is refused at its place; a plain value passes`, () => {
    const run = (value) => { const w = replayWorld(); return push(w, spec.build({ work: w.work }, value, k.file ? k : {}).refs[0][1]); };
    const bad = run(k.file ? k.file : k.value);
    assert.ok(!bad.pass);
    assert.ok(bad.findings.some((f) => f.rule === k.rule && spec.place.test(f.file)), `no ${k.rule} at ${way}: ${bad.findings.map((f) => `${f.rule}@${f.file}`).join(' ')}`);
    if (!k.file) { const good = run('plain-value'); assert.deepEqual(good.findings, []); assert.ok(good.pass); }
  });
}
