// A tree scan allows the owner's own account name in its own web addresses (as the push check does), and nowhere else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runGate } from '../src/gate.mjs';
import { runDiff } from '../src/diffscan.mjs';
import { mk, sh, gateOpts, CLEAN } from './helpers.mjs';

const HANDLE = ['quillmoor', 'harbour'].join('');
const cmd = () => { const f = path.join(mk('own-list-'), 'list'); fs.writeFileSync(f, `${HANDLE}\n`); return `cat ${f}`; };

function repoWith(text, remote) {
  const d = mk('own-repo-');
  fs.cpSync(CLEAN, d, { recursive: true });
  fs.writeFileSync(path.join(d, 'notes.md'), `${text}\n`);
  sh(d, ['init', '-q', '-b', 'main']);
  if (remote) sh(d, ['remote', 'add', 'origin', remote]);
  sh(d, ['add', '-A', '-f']); sh(d, ['commit', '-q', '-m', 'add files']);
  return d;
}
const words = (d) => runGate(d, gateOpts({ privateListCommand: cmd() })).findings.filter((f) => f.rule === 'private-word');

test('the owner handle in the repository\'s own address is not a find', () => {
  const d = repoWith(`see https://github.com/${HANDLE}/tool`, `https://github.com/${HANDLE}/tool.git`);
  assert.equal(words(d).length, 0);
});

test('the same word in a longer name or in a repository of another owner still fires', () => {
  const a = repoWith(`${HANDLE}-extra`, `https://github.com/${HANDLE}/tool.git`);
  assert.ok(words(a).length > 0);
  const b = repoWith(`see https://github.com/${HANDLE}/tool`, 'https://github.com/someone-else/tool.git');
  assert.ok(words(b).length > 0);
  const c = repoWith(`see https://github.com/${HANDLE}/tool`);
  assert.ok(words(c).length > 0);
});

test('a diff scan allows the owner handle of the repository in its own address, and nothing else', () => {
  const diff = (t) => `diff --git a/w.yml b/w.yml\n--- /dev/null\n+++ b/w.yml\n@@ -0,0 +1 @@\n+${t}\n`;
  const own = `uses: ${HANDLE}/tool/action@v1`;
  const ok = runDiff(diff(own), { privateListCommand: cmd(), owner: HANDLE });
  assert.equal(ok.findings.filter((f) => f.rule === 'private-word').length, 0);
  const bad = runDiff(diff(own), { privateListCommand: cmd(), owner: 'someone-else' });
  assert.ok(bad.findings.some((f) => f.rule === 'private-word'));
  const longer = runDiff(diff(`${HANDLE}-extra`), { privateListCommand: cmd(), owner: HANDLE });
  assert.ok(longer.findings.some((f) => f.rule === 'private-word'));
});

test('a uses: pin line may name an action owner that holds a private word, and nothing else on a line may', () => {
  const sha = 'a'.repeat(40);
  const diff = (t) => `diff --git a/w.yml b/w.yml\n--- /dev/null\n+++ b/w.yml\n@@ -0,0 +1 @@\n+${t}\n`;
  const n = (t, owner) => runDiff(diff(t), { privateListCommand: cmd(), owner }).findings.filter((f) => f.rule === 'private-word').length;
  assert.equal(n(`      - uses: ${HANDLE}-org/tool@${sha} # v1.2.3`, 'someone-else'), 0);
  assert.equal(n(`- uses: ${HANDLE}-org/tool/sub@${sha}`, null), 0);
  assert.ok(n(`      - uses: ${HANDLE}-org/tool@v1`, 'someone-else') > 0);
  assert.ok(n(`      - uses: ${HANDLE}-org/tool@${sha} # ${HANDLE} said so`, 'someone-else') > 0);
  assert.ok(n(`      - run: echo ${HANDLE}-org/tool@${sha}`, 'someone-else') > 0);
});
