import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runGate } from '../src/gate.mjs';
import { sh, candidate, gateOpts, CLEAN, OK_ID, fixtureHistory, leakDir } from './helpers.mjs';
import { PRIVATE_WORD } from './plants.mjs';

// The synthetic token that only the TEST word list knows (fixtures/leaks/08-wordlist-hit).
const TOKEN = PRIVATE_WORD;

// Adds `content` as `name`, then deletes it in the next commit: the token lives only in history.
function plantInHistory(name, content) {
  const dir = candidate([CLEAN]);
  fs.writeFileSync(path.join(dir, 'docs', name), content);
  sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'add']);
  sh(dir, ['rm', '-q', `docs/${name}`]); sh(dir, ['commit', '-q', '-m', 'drop']);
  return runGate(dir, gateOpts({ skipSelfCheck: true })).findings.filter((x) => x.rule === 'private-word');
}

test('history scan: plain file name (control) is caught', () => {
  assert.ok(plantInHistory('plain.md', `${TOKEN}\n`).some((x) => x.file.startsWith('history:') && x.file.endsWith('docs/plain.md')));
});

test('history scan: a file whose name git quotes (non-ASCII) is still scanned', () => {
  const f = plantInHistory('café.md', `${TOKEN}\n`);
  assert.ok(f.some((x) => x.file.startsWith('history:') && x.file.endsWith('docs/café.md') && x.line === 1));
});

test('history scan: an added line starting "++ " does not turn the scan off', () => {
  const f = plantInHistory('plusplus.md', `++ x\n${TOKEN}\n`);
  assert.ok(f.some((x) => x.file.startsWith('history:') && x.file.endsWith('docs/plusplus.md') && x.line === 2));
});

// Adds `rel` with `content`, deletes it in the next commit, and returns every finding.
function deletedFile(rel, content) {
  const dir = candidate([CLEAN]);
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), content);
  sh(dir, ['add', '-f', rel]); sh(dir, ['commit', '-q', '-m', 'add']);
  sh(dir, ['rm', '-q', rel]); sh(dir, ['commit', '-q', '-m', 'drop']);
  return runGate(dir, gateOpts({ skipSelfCheck: true })).findings;
}
const isHist = (x, rule, tail) => x.rule === rule && /^history:[0-9a-f]{8}:/.test(x.file) && x.file.endsWith(tail);

test('history scan: a deleted .env is a secret-file finding', () => {
  assert.ok(deletedFile('.env', 'K=1\n').some((x) => isHist(x, 'secret-file', ':.env')));
});

test('history scan: a deleted .pem is a secret-file finding', () => {
  assert.ok(deletedFile('x.pem', 'abc\n').some((x) => isHist(x, 'secret-file', ':x.pem')));
});

test('history scan: a deleted image with metadata is an image-metadata finding', () => {
  const png = fs.readFileSync(path.join(leakDir('07-image-metadata'), 'tree', 'images', 'avatar.png'));
  assert.ok(deletedFile('images/old.png', png).some((x) => isHist(x, 'image-metadata', ':images/old.png')));
});

test('history scan: a deleted binary file is a binary-file finding', () => {
  assert.ok(deletedFile('docs/blob.md', Buffer.from([1, 0, 2, 0, 3])).some((x) => isHist(x, 'binary-file', ':docs/blob.md')));
});

test('history scan: a deleted extensionless script with a shebang is not a finding', () => {
  assert.deepEqual(deletedFile('bin/run', '#!/bin/sh\necho hi\n'), []);
});

test('history scan: a secret file still in the tree gives one finding, not a second one from history', () => {
  const dir = candidate([CLEAN]);
  fs.writeFileSync(path.join(dir, '.env'), 'K=1\n');
  sh(dir, ['add', '-f', '.env']); sh(dir, ['commit', '-q', '-m', 'add']);
  const f = runGate(dir, gateOpts({ skipSelfCheck: true })).findings.filter((x) => x.rule === 'secret-file');
  assert.equal(f.length, 1);
  assert.equal(f[0].file, '.env');
});

test('history scan: text added only by a merge resolution (file deleted next commit) is scanned', () => {
  const dir = candidate([CLEAN]);
  sh(dir, ['checkout', '-q', '-b', 'side']);
  fs.writeFileSync(path.join(dir, 'docs', 'side.md'), 'side\n');
  sh(dir, ['add', 'docs/side.md']); sh(dir, ['commit', '-q', '-m', 'side']);
  sh(dir, ['checkout', '-q', 'main']);
  fs.writeFileSync(path.join(dir, 'docs', 'main.md'), 'main\n');
  sh(dir, ['add', 'docs/main.md']); sh(dir, ['commit', '-q', '-m', 'main']);
  sh(dir, ['merge', '-q', '--no-commit', '--no-ff', 'side']);
  fs.writeFileSync(path.join(dir, 'docs', 'only-merge.md'), `${TOKEN}\n`);
  sh(dir, ['add', 'docs/only-merge.md']); sh(dir, ['commit', '-q', '-m', 'merge']);
  sh(dir, ['rm', '-q', 'docs/only-merge.md']); sh(dir, ['commit', '-q', '-m', 'drop']);
  const f = runGate(dir, gateOpts({ skipSelfCheck: true })).findings.filter((x) => x.rule === 'private-word');
  assert.ok(f.some((x) => x.file.startsWith('history:') && x.file.endsWith('docs/only-merge.md') && x.line === 1));
});

test('tag scan: an annotated tag message is scanned; a lightweight tag is skipped without error', () => {
  const dir = candidate([CLEAN]);
  sh(dir, ['tag', 'light']);
  assert.deepEqual(runGate(dir, gateOpts({ skipSelfCheck: true })).findings, []);
  sh(dir, ['tag', '-a', 'v1', '-m', `release\n\n${TOKEN}`]);
  const f = runGate(dir, gateOpts({ skipSelfCheck: true })).findings.filter((x) => x.rule === 'private-word');
  assert.ok(f.some((x) => x.file.startsWith('tag:') && x.line === 3));
});

test('tag scan: the inner tag of a tag of a tag is scanned (message and tagger)', () => {
  const dir = candidate([CLEAN]);
  sh(dir, ['tag', '-a', 'inner', '-m', `x\n\n${TOKEN}`], OK_ID, { GIT_COMMITTER_NAME: 'Someone Else', GIT_COMMITTER_EMAIL: 'someone@example.invalid' });
  sh(dir, ['tag', '-a', 'outer', '-m', 'clean', 'inner']);
  sh(dir, ['tag', '-d', 'inner']);
  const f = runGate(dir, gateOpts({ skipSelfCheck: true })).findings;
  assert.ok(f.some((x) => x.rule === 'private-word' && x.file.startsWith('tag:') && x.line === 3));
  assert.ok(f.some((x) => x.rule === 'identity' && x.file.startsWith('tag:')));
});

test('tag scan: a tagger name or email that is not allowed is an identity finding', () => {
  const dir = candidate([CLEAN]);
  sh(dir, ['tag', '-a', 'v1', '-m', 'release'], OK_ID, { GIT_COMMITTER_NAME: 'Someone Else', GIT_COMMITTER_EMAIL: 'someone@example.invalid' });
  assert.ok(runGate(dir, gateOpts({ skipSelfCheck: true })).findings.some((x) => x.rule === 'identity' && x.file.startsWith('tag:')));
  const ok = candidate([CLEAN]);
  sh(ok, ['tag', '-a', 'v2', '-m', 'release']);
  assert.ok(!runGate(ok, gateOpts({ skipSelfCheck: true })).findings.some((x) => x.rule === 'identity'));
});

test('history scan: a commit message line "@@LG-ENDMSG" does not end the message early', () => {
  const dir = candidate([CLEAN]);
  sh(dir, ['commit', '-q', '--allow-empty', '-m', `subject\n\n@@LG-ENDMSG\n${TOKEN}`]);
  const f = runGate(dir, gateOpts({ skipSelfCheck: true })).findings.filter((x) => x.rule === 'private-word');
  assert.ok(f.some((x) => x.file.startsWith('commit:') && x.line === 4));
});

// A fixed history that pins every history finding, so a change to how the scan reads git must report the same list.
// It holds renames (git sees a delete and an add), deletions, binary files, paths with spaces, a tab and non-ASCII
// characters, a file that becomes a symlink, a file that becomes a folder, and a merge whose result differs from both parents.
function pinnedHistory() {
  const dir = candidate([CLEAN]);
  const put = (rel, content) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), content); };
  const commit = (msg, ...paths) => { sh(dir, ['add', '-f', '--', ...paths]); sh(dir, ['commit', '-q', '-m', msg]); };
  const SHARED = `docs/shared ${TOKEN}.md`; const PLAIN = `docs/plain ${TOKEN}.md`;
  const bin = Buffer.from([0x89, 0, 1, 2, 0, 3]);
  put('docs/my notes.md', `intro\n${TOKEN}\n`); put(PLAIN, 'a\nb\n'); put('assets/data one.bin', bin); put('docs/tab\there.md', `${TOKEN}\n`); put('docs/naïve.md', `x\n${TOKEN}\n`); put(SHARED, 'one\n');
  commit('c1 add', 'docs/my notes.md', PLAIN, 'assets/data one.bin', 'docs/tab\there.md', 'docs/naïve.md', SHARED);
  sh(dir, ['mv', 'docs/my notes.md', 'docs/our notes.md']); sh(dir, ['mv', 'assets/data one.bin', 'assets/data two.bin']);
  put(PLAIN, `a\n${TOKEN}\nb\n`);
  commit('c2 rename', PLAIN);
  put('.env', 'K=1\n'); put('keys/old key.pem', 'abc\n');
  commit('c3 secrets', '.env', 'keys/old key.pem');
  sh(dir, ['rm', '-q', '.env', 'keys/old key.pem', 'docs/tab\there.md', 'assets/data two.bin']);
  sh(dir, ['commit', '-q', '-m', 'c4 delete']);
  fs.rmSync(path.join(dir, PLAIN)); fs.symlinkSync('our notes.md', path.join(dir, PLAIN));
  sh(dir, ['rm', '-q', 'docs/naïve.md']); put('docs/naïve.md/inner file.md', `${TOKEN}\n`);
  commit('c5 types', PLAIN, 'docs/naïve.md/inner file.md');
  sh(dir, ['checkout', '-q', '-b', 'side']);
  put(SHARED, 'one\nside\n'); put('docs/side only.md', `${TOKEN}\n`);
  commit('c6 side', SHARED, 'docs/side only.md');
  sh(dir, ['checkout', '-q', 'main']);
  put(SHARED, 'main\none\n');
  commit('c7 main', SHARED);
  sh(dir, ['merge', '-q', '--no-commit', '--no-ff', 'side']);
  put(SHARED, `main\none\nside\n${TOKEN}\n`);
  commit('c8 merge', SHARED, 'docs/side only.md');
  sh(dir, ['rm', '-q', '-r', SHARED, 'docs/side only.md', 'docs/naïve.md']); put('docs/naïve.md', 'clean\n');
  commit('c9 drop', 'docs/naïve.md');
  // Commit ids change with the clock: name each commit by its subject's first word.
  const names = new Map(sh(dir, ['log', '--all', '--format=%H %s']).trim().split('\n').map((l) => [l.slice(0, 8), l.split(' ')[1]]));
  return runGate(dir, gateOpts({ skipSelfCheck: true })).findings
    .map((x) => `${x.rule} ${x.file.replace(/^(history|commit):([0-9a-f]{8})/, (_, k, c) => `${k}:${names.get(c)}`)}:${x.line}`).sort();
}

test('history scan: findings on a fixed history with renames, deletions, binaries and spaces stay the same', () => {
  // gitleaks reads a name as a one-line text (line 1, where the old scan said 0), and it reads no rename, or a file that replaces a folder of its name:
  // a renamed file's word is found in the commit that first added it, so only the last one is a loss.
  // Line 5 of the merge's shared file is the second parent's "+++" header, read as content after the first hunk: pinned as found today.
  const W = TOKEN;
  assert.deepEqual(pinnedHistory(), [
    'binary-file history:c1:assets/data one.bin:0',
    'binary-file history:c2:assets/data two.bin:0',
    'disallowed-file history:c1:assets/data one.bin:0',
    'disallowed-file history:c2:assets/data two.bin:0',
    'private-word docs/our notes.md:2',
    `private-word docs/plain ${W}.md:1`,
    'private-word history:c1:docs/my notes.md:2',
    'private-word history:c1:docs/naïve.md:2',
    `private-word history:c1:docs/plain ${W}.md:1`,
    `private-word history:c1:docs/shared ${W}.md:1`,
    'private-word history:c1:docs/tab\there.md:1',
    `private-word history:c2:docs/plain ${W}.md:1`,
    `private-word history:c2:docs/plain ${W}.md:2`,
    `private-word history:c5:docs/plain ${W}.md:1`,
    `private-word history:c6:docs/shared ${W}.md:1`,
    'private-word history:c6:docs/side only.md:1',
    `private-word history:c7:docs/shared ${W}.md:1`,
    `private-word history:c8:docs/shared ${W}.md:1`,
    `private-word history:c8:docs/shared ${W}.md:4`,
    'private-word history:c8:docs/side only.md:1',
    'secret-file history:c3:.env:0',
    'secret-file history:c3:keys/old key.pem:0',
    `symlink docs/plain ${W}.md:0`,
  ]);
});

// Recorded from the gate before the history scan read its blobs through one `cat-file --batch`: the same bytes must come back.
test('history scan: findings on every fixture tree, each one only in history, match the recorded list byte for byte', () => {
  const recorded = fs.readFileSync(path.join(import.meta.dirname, 'history-findings.json'), 'utf8');
  assert.equal(`${JSON.stringify(fixtureHistory(), null, 2)}\n`, recorded);
});
