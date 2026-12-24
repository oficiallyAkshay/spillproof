import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { writeWordlist, loadWordlist, lineHits } from '../src/wordlist.mjs';
import { runGate } from '../src/gate.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, sh, candidate, gateOpts, fixturePack, CLEAN, GIT_ENV, TEST_LIST } from './helpers.mjs';
import { PRIVATE_WORD } from './plants.mjs';

test('word list matches words, 2- and 3-word n-grams and emails; case-insensitive; no false hit', () => {
  const f = path.join(mk('wl-'), 'w.hashes');
  writeWordlist(f, 'aa'.repeat(16), ['zorblax', 'quuxen blorp', 'one two three', 'who@zed-example.invalid']);
  const l = loadWordlist(f);
  assert.equal(fs.statSync(f).mode & 0o777, 0o600);
  assert.ok(lineHits(l, 'the ZORBLAX engine'));
  assert.ok(lineHits(l, 'a Quuxen-Blorp thing'));
  assert.ok(lineHits(l, 'x one TWO three y'));
  assert.ok(lineHits(l, 'mail <who@zed-example.invalid>'));
  assert.ok(!lineHits(l, 'nothing to see here'));
  assert.ok(!fs.readFileSync(f, 'utf8').includes('zorblax'));
});

test('a zero-width or format character inside a listed word does not hide it (TEST list)', () => {
  const l = loadWordlist(TEST_LIST);
  assert.ok(lineHits(l, PRIVATE_WORD));
  for (const cp of ['​', '‌', '‍', '⁠', '﻿', '­']) assert.ok(lineHits(l, `see ${PRIVATE_WORD.slice(0, 7)}${cp}${PRIVATE_WORD.slice(7)} here`), cp.codePointAt(0).toString(16));
});

test('a look-alike letter in a listed word does not hide it (TEST list)', () => {
  const l = loadWordlist(TEST_LIST);
  assert.ok(lineHits(l, PRIVATE_WORD.replace('o', 'о')));       // Cyrillic o
  assert.ok(lineHits(l, PRIVATE_WORD.replace('a', 'а')));       // Cyrillic a
  assert.ok(lineHits(l, PRIVATE_WORD.replace('o', 'ο')));       // Greek omicron
  assert.ok(lineHits(l, `ｚｑｘ${PRIVATE_WORD.slice(3)}`)); // full-width letters (NFKC)
  assert.ok(!lineHits(l, `${PRIVATE_WORD.slice(0, 7)} ${PRIVATE_WORD.slice(7).replace('o', '')}`));
});

test('a listed non-ASCII token is stored whole and found whole, composed or decomposed', () => {
  const f = path.join(mk('wl-'), 'w.hashes');
  writeWordlist(f, 'bb'.repeat(16), ['zqxélan', 'zqxдомик']);
  const l = loadWordlist(f);
  assert.ok(lineHits(l, 'ZQXÉLAN was here'));
  assert.ok(lineHits(l, 'zqxélan'));
  assert.ok(lineHits(l, 'zqxдомик'));
  assert.ok(!lineHits(l, 'zqx lan'));
});

test('generator folds the same way as the scanner: non-ASCII and look-alike names are found', () => {
  const home = mk('home-'); const root = mk('repos-'); const out = path.join(mk('sec-'), 'wordlist.hashes');
  fs.mkdirSync(path.join(root, 'Zqxünikorn')); fs.mkdirSync(path.join(root, 'zqxplоrg'));
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--out', out, '--repos-root', root], { env: { ...GIT_ENV, HOME: home }, encoding: 'utf8' });
  assert.equal(r.status, 0);
  const l = loadWordlist(out);
  assert.ok(lineHits(l, 'a zqxünikorn b'));
  assert.ok(lineHits(l, 'zqxplorg'));
  assert.ok(lineHits(l, 'zqxpl​оrg'));
});

test('a list in the old v1 format is refused with a note and the gate fails', () => {
  const f = path.join(mk('wl-'), 'old.hashes');
  fs.writeFileSync(f, fs.readFileSync(TEST_LIST, 'utf8').replace('wordlist v2', 'wordlist v1'), { mode: 0o600 });
  assert.ok(loadWordlist(f).stale);
  const r = runGate(candidate([CLEAN]), { findingsDir: mk('find-'), wordlist: f, testWordlist: TEST_LIST, skipSelfCheck: true, packList: fixturePack });
  assert.ok(r.findings.some((x) => x.rule === 'wordlist-missing'));
  assert.ok(r.notes.some((n) => /old format/.test(n) && /rebuild/.test(n)));
});

test('a word list cut short (count line does not match its entries) fails the gate, naming the check by role only', () => {
  const dir = mk('wl-zqxshort-'); const f = path.join(dir, 'short.hashes');
  writeWordlist(f, 'cc'.repeat(16), ['zorblax', 'quuxen blorp', 'zqxplugh']);
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  fs.writeFileSync(f, `${lines.slice(0, 5).join('\n')}\n`, { mode: 0o600 });   // header, salt, count=3, two of three hashes
  assert.ok(loadWordlist(f).short);
  const r = runGate(candidate([CLEAN]), { findingsDir: mk('find-'), wordlist: f, skipSelfCheck: true, packList: fixturePack });
  assert.equal(r.pass, false);
  assert.ok(r.findings.some((x) => x.rule === 'wordlist-missing' && x.file === 'wordlist'), JSON.stringify(r.findings));
  assert.ok(r.notes.some((n) => /count line does not match/.test(n)), r.notes.join('|'));
  assert.ok(!JSON.stringify(r).includes('zqxshort'), 'finding or note carried the word list path');
});

test('a whole word list with a matching count line still loads and the gate passes', () => {
  const f = path.join(mk('wl-'), 'whole.hashes');
  writeWordlist(f, 'dd'.repeat(16), ['zorblax', 'quuxen blorp', 'zqxplugh']);
  assert.equal(loadWordlist(f).size, 3);
  assert.equal(loadWordlist(TEST_LIST).size, 1);
  const r = runGate(candidate([CLEAN]), { findingsDir: mk('find-'), wordlist: f, skipSelfCheck: true, packList: fixturePack });
  assert.deepEqual(r.findings, []);
});

test('word hit is found in file content, file names, history and commit messages', () => {
  const tree = mk('tree-'); fs.cpSync(CLEAN, tree, { recursive: true });
  fs.writeFileSync(path.join(tree, 'docs', `${PRIVATE_WORD}-notes.md`), 'plain\n');
  const dir = candidate([tree]);
  fs.writeFileSync(path.join(dir, 'docs', 'x.md'), `${PRIVATE_WORD}\n`); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', `mention ${PRIVATE_WORD}`]);
  sh(dir, ['rm', '-q', 'docs/x.md']); sh(dir, ['commit', '-q', '-m', 'drop']);
  const f = runGate(dir, gateOpts()).findings.filter((x) => x.rule === 'private-word');
  assert.ok(f.some((x) => x.file === `docs/${PRIVATE_WORD}-notes.md`));
  assert.ok(f.some((x) => x.file.startsWith('commit:')));
  assert.ok(f.some((x) => x.file.startsWith('history:') && x.file.endsWith('docs/x.md')));
});

test('generator prints only a count, writes a mode-600 hash-only file, and never the candidates', () => {
  const home = mk('home-'); const root = mk('repos-'); const out = path.join(mk('sec-'), 'wordlist.hashes');
  fs.mkdirSync(path.join(root, 'secretprojectzzq')); fs.writeFileSync(path.join(home, '.gitconfig'), '[user]\n\tname = Zyx Qwertyuiop\n\temail = zyx@qwerty-host.invalid\n');
  const clone = candidate([CLEAN], { id: { name: 'Plugh Xyzzy', email: 'plugh@xyzzy-corp.invalid' } });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--out', out, '--repos-root', root, '--clone', clone], { env: { ...GIT_ENV, HOME: home }, encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout.trim(), /^wordlist written: count=\d+ files=\d+$/);
  assert.equal(r.stderr, '');
  const text = fs.readFileSync(out, 'utf8');
  assert.equal(fs.statSync(out).mode & 0o777, 0o600);
  for (const s of ['secretprojectzzq', 'qwertyuiop', 'xyzzy', 'plugh', 'qwerty-host']) assert.ok(!text.toLowerCase().includes(s));
  const l = loadWordlist(out);
  for (const s of ['secretprojectzzq here', 'Zyx Qwertyuiop', 'xyzzy-corp.invalid', 'plugh@xyzzy-corp.invalid']) assert.ok(lineHits(l, s), s);
  assert.ok(!lineHits(l, 'ordinary words about the weather'));
});

test('generator reads folders named as arguments or in a clones file: names, package names, remote hosts and repository names, and counts the files it read', () => {
  const home = mk('home-'); const out = path.join(mk('sec-'), 'wordlist.hashes');
  const clone = path.join(mk('code-'), 'glimmerquay-portal');
  fs.cpSync(CLEAN, clone, { recursive: true });
  fs.writeFileSync(path.join(clone, 'package.json'), '{ "name": "@vorpalnet/glimmerquay-ui" }\n');
  sh(clone, ['init', '-q', '-b', 'main']); sh(clone, ['add', '-A']); sh(clone, ['commit', '-q', '-m', 'x']);
  fs.writeFileSync(path.join(clone, 'b.md'), 'y\n'); sh(clone, ['add', 'b.md'], { name: 'helperbot[bot]', email: '123+helperbot[bot]@users.noreply.github.com' }); sh(clone, ['commit', '-q', '-m', 'y'], { name: 'helperbot[bot]', email: '123+helperbot[bot]@users.noreply.github.com' });
  sh(clone, ['remote', 'add', 'origin', 'ssh://git@git.trundlewick.example:2222/team/brackenmoor-api.git']);
  sh(clone, ['remote', 'add', 'pub', 'https://github.com/someone/quibbleton-docs.git']);
  const plain = path.join(mk('code-'), 'fennimore-notes'); fs.mkdirSync(plain);
  const list = path.join(mk('cl-'), 'clones.txt'); fs.writeFileSync(list, `${clone}\n`);
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--out', out, '--clones-file', list, plain], { env: { ...GIT_ENV, HOME: home }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  // read: the clones file, the clone's package.json and its .git/config
  assert.match(r.stdout.trim(), /^wordlist written: count=\d+ files=3$/);
  const l = loadWordlist(out);
  for (const s of ['glimmerquay-portal', 'vorpalnet', 'git.trundlewick.example', 'brackenmoor-api', 'quibbleton-docs', 'fennimore']) assert.ok(lineHits(l, s), s);
  assert.ok(!lineHits(l, 'see github.com for the code'), 'a shared host is not on the list');
  for (const s of ['helperbot', 'helperbot[bot]', '123+helperbot[bot]@users.noreply.github.com', 'test-bot@users.noreply.github.com', 'users.noreply.github.com']) assert.ok(!lineHits(l, s), `${s}: a bot and a hidden email are public`);
});

test('generator leaves a personal mailbox domain such as live.com off the list, whichever list names it', () => {
  const home = mk('home-'); const out = path.join(mk('sec-'), 'wordlist.hashes');
  const clone = candidate([CLEAN], { id: { name: 'Zork Blorptan', email: ['zorkb', 'live.com'].join('@') } });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--out', out, '--clone', clone], { env: { ...GIT_ENV, HOME: home }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const l = loadWordlist(out);
  assert.ok(lineHits(l, 'zork blorptan'));
  assert.ok(!lineHits(l, 'mail me at live.com today'));
});

const lockedRun = (args) => {
  const d = mk('locked-'); const out = path.join(mk('sec-'), 'wordlist.hashes');
  fs.chmodSync(d, 0);
  try { return { r: spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--out', out, ...args(d)], { env: { ...GIT_ENV, HOME: mk('home-') }, encoding: 'utf8' }), out }; }
  finally { fs.chmodSync(d, 0o700); }
};
test('build-wordlist: a named folder that cannot be read exits 2 and writes no list', { skip: process.getuid?.() === 0 }, () => {
  const { r, out } = lockedRun((d) => [d]);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /the folder .* cannot be read/);
  assert.ok(!fs.existsSync(out));
});
test('build-wordlist: --clone on a folder that cannot be read says so, not "not a git repository"', { skip: process.getuid?.() === 0 }, () => {
  const { r, out } = lockedRun((d) => ['--clone', d]);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /the folder .* cannot be read/);
  assert.doesNotMatch(r.stderr, /not a git repository/);
  assert.ok(!fs.existsSync(out));
});
