// Four classes of private text, and the false alarms of the hand sweep. Every value here is made up and built from pieces.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { makeTextScanner } from '../src/content.mjs';
import { settingsFault } from '../src/settings.mjs';
import { writeWordlist, hashToken } from '../src/wordlist.mjs';
import { titleKey } from '../src/classes.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, sh, GIT_ENV, OK_ID, freshList, candidate, gateOpts } from './helpers.mjs';
import { runGate } from '../src/gate.mjs';

const j = (...p) => p.join('');
const TITLE = 'Plant the blue lantern in the north field';
const dir = mk('cls-');
const titleList = path.join(dir, 'titles.hashes');
writeWordlist(titleList, 'abcdef0123456789', [titleKey(TITLE)].map((t) => t));
// the list builder hashes normalized text, so a title key is what is stored
const scan = makeTextScanner({ classes: { ticketTeams: ['QZX'], titleList, privateRepoNames: ['hidden-moss-tool'] } });
const rules = (t, f = 'a.md') => scan(t, f);

test('an owner remark is refused, in each of its shapes', () => {
  assert.ok(rules(j('(owner, 2026-', '01-02): "keep it"')).includes('owner-remark'));
  assert.ok(rules(j('// (the owner, 2026-', '01-02)')).includes('owner-remark'));
  assert.ok(rules(j('(Jane Roe, 2026-', '01-02): "no"')).includes('owner-remark'));
  assert.ok(rules(j('the owner ', 'said: "ship it"')).includes('owner-remark'));
});
test('a date in brackets, a person in prose and a plain quote pass', () => {
  for (const t of ['(added, 2026-01-02)', 'Released (2026-01-02).', 'The owner of the repo may merge.', 'She said "hello"', 'f(a, b): "x"']) assert.deepEqual(rules(t), [], t);
});
test('an internal ticket id of a configured team is refused; others pass', () => {
  assert.ok(rules(j('see QZX', '-4821 for it')).includes('ticket-id'));
  assert.deepEqual(rules(j('QZX', '-12 and ABC-4821 and QZXY-4821')), []);
  assert.deepEqual(makeTextScanner({})(j('QZX', '-4821')), []);
});
test('a board title is refused in a comment, a string and bare; other text passes', () => {
  for (const t of [TITLE, `// ${TITLE}`, `const t = "${TITLE}";`, `# ${TITLE.toUpperCase()}.`, `title: ${TITLE}`]) assert.ok(rules(t).includes('board-title'), t);
  assert.deepEqual(rules('Plant the blue lantern'), []);
  assert.deepEqual(rules('const t = "a normal string of text";'), []);
});
test('a private repository name is refused as a whole name only', () => {
  assert.ok(rules('clone hidden-moss-tool now').includes('private-repo-name'));
  assert.ok(rules('github.com/x/Hidden-Moss-Tool').includes('private-repo-name'));
  assert.deepEqual(rules('hidden-moss-tools and my-hidden-moss-tool'), []);
});
test('a title list that cannot be read is a problem, never a skip', () => {
  assert.equal(makeTextScanner({ classes: { titleList: path.join(dir, 'none') } }).problems.length, 1);
  assert.equal(settingsFault({ titleList: 3 }, 'settings') !== null, true);
  assert.equal(settingsFault({ ticketTeams: ['QZX'], titleList: 'a', privateRepoNames: ['b'] }, 'settings'), null);
});
test('the finding names the rule and the place, never the value', () => {
  const t = mk('clsg-'); sh(t, ['init', '-q', '-b', 'main']);
  fs.writeFileSync(path.join(t, 'n.md'), `x\nsee ${j('QZX', '-4821')}\n`);
  sh(t, ['add', '-A'], OK_ID); sh(t, ['commit', '-q', '-m', 'work'], OK_ID);
  const cfg = path.join(dir, 'cfg.json'); fs.writeFileSync(cfg, JSON.stringify({ ticketTeams: ['QZX'], allowNoWordlist: true }));
  const r = spawnSync('node', [path.join(ROOT, 'bin', 'spillproof.mjs'), t, '--config', cfg, '--json'], { env: { ...GIT_ENV, SPILLPROOF_FINDINGS_DIR: mk('f-') }, encoding: 'utf8' });
  assert.ok(r.stdout.includes('ticket-id'), r.stdout + r.stderr);
  assert.ok(!r.stdout.includes('4821'));
});

// the false alarms of the hand sweep
test('made-up home folders pass, a real-looking one is still refused', () => {
  const plain = makeTextScanner({});
  for (const u of ['dev', 'tester', 'sample', 'codespace', 'admin', 'demo']) assert.deepEqual(plain(`${j('/ho', 'me/')}${u}/x`), [], u);
  assert.ok(plain(j('/Us', 'ers/zqwtrue/x')).includes('private-path'));
  assert.ok(plain(j('/ho', 'me/zqwtrue/x')).includes('private-path'));
});
test('a real private host name is still refused in a code file', () => {
  const plain = makeTextScanner({});
  assert.ok(plain(`const h = "${j('build-box.', 'local')}";`, 'a.mjs').includes('hostname'));
  assert.deepEqual(plain(`const n = ${j('cells.', 'local')}.length;`, 'a.mjs'), []);
});

// no remote
test('a repository with no remote gets a full scan of its history', () => {
  const t = mk('nor-'); sh(t, ['init', '-q', '-b', 'main']);
  fs.writeFileSync(path.join(t, 'a.mjs'), 'export const a = 1;\n'); sh(t, ['add', '-A'], OK_ID); sh(t, ['commit', '-q', '-m', 'one'], OK_ID);
  const sha = sh(t, ['rev-parse', 'HEAD']).trim();
  const env = { ...GIT_ENV, HOME: mk('h-'), SPILLPROOF_WORDLIST: freshList(), SPILLPROOF_FINDINGS_DIR: mk('f-') };
  const run = () => spawnSync('node', [path.join(ROOT, 'bin', 'spillproof.mjs'), '--push', t], { env, encoding: 'utf8', input: `refs/heads/main ${sha} refs/heads/main ${'0'.repeat(40)}\n` });
  const ok = run(); assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.ok(!/did not answer/.test(ok.stdout + ok.stderr));
  fs.writeFileSync(path.join(t, 'b.md'), `see ${j('/Users/', 'zqwtrue/x')}\n`); sh(t, ['add', '-A'], OK_ID); sh(t, ['commit', '-q', '-m', 'two'], OK_ID);
  const sha2 = sh(t, ['rev-parse', 'HEAD']).trim();
  const bad = spawnSync('node', [path.join(ROOT, 'bin', 'spillproof.mjs'), '--push', t], { env, encoding: 'utf8', input: `refs/heads/main ${sha2} refs/heads/main ${'0'.repeat(40)}\n` });
  assert.notEqual(bad.status, 0); assert.ok(!(bad.stdout + bad.stderr).includes('zqwtrue'));
});

test('a fixture value that is plainly fake passes the key rule; a random one is still refused', () => {
  const t = mk('key-'); fs.cpSync(path.join(ROOT, 'fixtures', 'clean', 'tree'), t, { recursive: true });
  fs.writeFileSync(path.join(t, 'fake.mjs'), `export const API_KEY = "${j('fake', 'Q7ZXKD4MWPLN3RTBvR8sYc2HfJ6aE9uNbT1kG5mXw0pL')}";\n`);
  const g = candidate([t]);
  assert.deepEqual(runGate(g, gateOpts()).findings.filter((f) => /key|secret/.test(f.rule)), []);
  fs.writeFileSync(path.join(t, 'real.mjs'), `export const API_KEY = "${j('Q7ZXKD4MWPLN3RTBvR8s', 'Yc2HfJ6aE9uNbT1kG5mXw0pL')}";\n`);
  assert.ok(runGate(candidate([t]), gateOpts()).findings.some((f) => /key|secret/.test(f.rule)));
});
