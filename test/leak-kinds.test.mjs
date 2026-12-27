// The eight named leak kinds, each refused by the real scanner (the CI refuses job runs scripts/refuses.mjs on the same kinds).
// Every word, key, address, contact and history here is made up and put together while the test runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runPush } from '../src/push.mjs';
import { runGate } from '../src/gate.mjs';
import { makeTextScanner } from '../src/content.mjs';
import { candidate, gateOpts, CLEAN, mk, sh, GIT_ENV, OK_ID } from './helpers.mjs';
import { AWS_ID, TOKEN, ipOf, homeOf } from './plants.mjs';

const WORD = ['quillmoor', 'harbour'].join('');
const listCmd = (lines) => { const f = path.join(mk('ref-'), 'list'); fs.writeFileSync(f, `${lines.join('\n')}\n`); return `cat ${f}`; };
const write = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
const add = (dir, msg) => { sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', '-m', msg]); };
const rules = (res) => res.findings.map((f) => f.rule);

// A bare remote with a clean history, and a clone of it; `files` are committed in the clone and pushed as a new branch.
function pushOf(files, { command = listCmd([WORD]), message = 'add files', ref = 'refs/heads/work', opts = {} } = {}) {
  const base = mk('ref-w-');
  const remote = path.join(base, 'remote.git'); sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const work = path.join(base, 'work'); fs.mkdirSync(work); sh(work, ['init', '-q', '-b', 'main']);
  write(work, 'README.md', '# project\n'); add(work, 'first'); sh(work, ['push', '-q', remote, 'main']);
  for (const [f, t] of Object.entries(files)) write(work, f, t);
  add(work, message);
  const sha = sh(work, ['rev-parse', 'HEAD']).trim();
  return runPush({ dir: work, lines: `${ref} ${sha} ${ref} ${'0'.repeat(40)}\n`, remote: 'origin', url: remote, opts: { findingsDir: mk('find-'), allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email], privateListCommand: command, ...opts }, env: { ...GIT_ENV, PATH: process.env.PATH } });
}
const gateOn = (files, opts = {}) => {
  const dir = candidate([CLEAN], { git: false });
  for (const [f, t] of Object.entries(files)) write(dir, f, t);
  return runGate(dir, gateOpts({ skipSelfCheck: true, ...opts }));
};

test('refuses-old-history: a branch that starts from a different first commit than the remote is refused', () => {
  const base = mk('ref-h-');
  const remote = path.join(base, 'remote.git'); sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const work = path.join(base, 'work'); fs.mkdirSync(work); sh(work, ['init', '-q', '-b', 'main']);
  write(work, 'README.md', '# project\n'); add(work, 'first'); sh(work, ['push', '-q', remote, 'main']);
  const old = path.join(base, 'old'); fs.mkdirSync(old); sh(old, ['init', '-q', '-b', 'main']);
  write(old, 'README.md', '# older copy\n'); add(old, 'first'); write(old, 'a.txt', 'x\n'); add(old, 'second');
  sh(work, ['fetch', '-q', old, 'main']);
  const sha = sh(work, ['rev-parse', 'FETCH_HEAD']).trim();
  const res = runPush({ dir: work, lines: `refs/heads/revive ${sha} refs/heads/revive ${'0'.repeat(40)}\n`, remote: 'origin', url: remote, opts: { findingsDir: mk('find-'), allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email], privateListCommand: listCmd([WORD]) }, env: { ...GIT_ENV, PATH: process.env.PATH } });
  assert.equal(res.pass, false); assert.ok(rules(res).includes('old-history'));
});

test('refuses-private-words: a private word in a file, a commit message and a branch name is refused, in any case', () => {
  assert.ok(rules(pushOf({ 'a.md': `see ${WORD.toUpperCase()}\n` })).includes('private-word'));
  assert.ok(pushOf({ 'a.md': 'clean\n' }, { message: `move ${WORD}` }).findings.some((f) => f.file.startsWith('commit:')));
  assert.ok(pushOf({ 'a.md': 'clean\n' }, { ref: `refs/heads/fix-${WORD}` }).findings.some((f) => f.file.startsWith('branch:')));
  assert.equal(pushOf({ 'a.md': 'clean\n' }).pass, true);
});

test('refuses-repo-names: the name of a private repository is refused in text', () => {
  const name = ['hidden-moss', 'tool'].join('-');
  const scan = makeTextScanner({ classes: { privateRepoNames: [name] } });
  assert.ok(scan(`see the ${name.toUpperCase()} repository`, 'a.md').length > 0);
  assert.deepEqual(scan('see the public repository', 'a.md'), []);
});

test('refuses-keys: a cloud key and a token are refused and never printed', () => {
  const res = pushOf({ 'src/c.mjs': `export const K = '${AWS_ID}';\nexport const T = '${TOKEN}';\n` });
  assert.equal(res.pass, false);
  assert.ok(!JSON.stringify(res).includes(AWS_ID) && !JSON.stringify(res).includes(TOKEN));
});

test('refuses-addresses: a private address, a Tailscale address, a home folder path and a private host are refused', () => {
  const res = pushOf({ 'a.md': [`host ${ipOf(10, 4, 7, 9)}`, `peer ${ipOf(100, 101, 5, 6)}`, `cd ${homeOf('zedfake', 'work')}`, `db ${['db', 'railway', 'internal'].join('.')}`, ''].join('\n') });
  for (const r of ['private-ip', 'tailscale-ip', 'private-path', 'hostname']) assert.ok(rules(res).includes(r), r);
});

test('refuses-contacts: a phone number, a personal email and a street address that are no standard fakes are refused', () => {
  const r = gateOn({ 'docs/a.md': `call ${['+1 415', '555', '0001'].join(' ')}\n`, 'docs/b.md': `write ${['pat', 'corp-mail.io'].join('@')}\n`, 'docs/c.md': `at ${['742', 'Evergreen', 'Terrace'].join(' ')}\n` });
  assert.deepEqual(r.findings.map((f) => f.rule).sort(), ['unknown-address', 'unknown-email', 'unknown-phone']);
  assert.ok(rules(pushOf({ 'a.md': `mail ${['zed.fake', 'gmail.com'].join('@')}\n` })).includes('personal-email'));
});

test('refuses-files: a message export, a notes file and a database are refused by name and by content', () => {
  const sqlite = Buffer.concat([Buffer.from('SQLite format 3\0'), Buffer.alloc(64)]);
  const dir = candidate([CLEAN], { git: false });
  for (const f of ['docs/inbox.mbox', 'MEMORY.md']) write(dir, f, 'x\n');
  fs.writeFileSync(path.join(dir, 'docs/data.png'), sqlite);
  const got = runGate(dir, gateOpts({ skipSelfCheck: true })).findings.map((f) => f.rule).filter((r) => /^(message-export|private-notes|database-file)$/.test(r));
  assert.deepEqual([...new Set(got)].sort(), ['database-file', 'message-export', 'private-notes']);
});

test('refuses-missing-list: no answer from the private list command stops a push', () => {
  for (const command of ['exit 3', 'true']) {
    const res = pushOf({ 'a.md': 'clean\n' }, { command });
    assert.equal(res.pass, false); assert.ok(res.faults.length >= 1);
  }
});
