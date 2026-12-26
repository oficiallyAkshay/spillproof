// The leak guard refuses unknown contact details, message exports, notes files and databases, and lets standard fakes pass.
// Every value here is synthetic. Key-shaped samples are joined from pieces so no line in this file has a key's shape.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runGate } from '../src/gate.mjs';
import { runPush, pushReport } from '../src/push.mjs';
import { settingsFault } from '../src/settings.mjs';
import { candidate, gateOpts, CLEAN, mk, sh, TEST_LIST, TEST_CMD, OK_ID, OK_SET } from './helpers.mjs';
import { PRIVATE_WORD } from './plants.mjs';

const write = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
const gateOn = (files, opts = {}) => {
  const dir = candidate([CLEAN], { git: false });
  for (const [f, t] of Object.entries(files)) write(dir, f, t);
  return runGate(dir, gateOpts({ skipSelfCheck: true, ...opts }));
};
const rules = (r) => r.findings.map((f) => `${f.rule} ${f.file}`).sort();

const PHONE = ['+1 415', '555', '0001'].join(' ');            // not the reserved range
const EMAIL = ['pat', 'corp-mail.io'].join('@');
const ADDRESS = ['742', 'Evergreen', 'Terrace'].join(' ');
const PRIVATE_EMAIL = [PRIVATE_WORD, 'corp-mail.io'].join('@'); // its first word is on the frozen test list

test('each kind of contact detail that is not a known fake is refused', () => {
  const r = gateOn({ 'docs/a.md': `call ${PHONE}\n`, 'docs/b.md': `write to ${EMAIL}\n`, 'docs/c.md': `lives at ${ADDRESS}\n`, 'docs/d.md': ['call (415) 555', '0100x or 212', '555', '0300\n'].join('-') });
  assert.deepEqual(rules(r), ['unknown-address docs/c.md', 'unknown-email docs/b.md', 'unknown-phone docs/a.md', 'unknown-phone docs/d.md']);
  assert.ok(!JSON.stringify(r).includes('Evergreen') && !JSON.stringify(r).includes('corp-mail'), 'a finding never carries the matched text');
});

test('standard fakes pass: example domains, .invalid and .test, reserved 555 numbers, provider sample keys', () => {
  const sample = ['AKIA', 'IOSFODNN7', 'EXAMPLE'].join('');
  const r = gateOn({ 'docs/ok.md': [
    'mail a@example.com, b@example.org, c@mail.example.com, d@host.invalid, e@lab.test',
    'call +1 415 555 0123, (212) 555-0100, 1-800-555-0199 or 415.555.0142',
    `the published sample key is ${sample}`,
    'version 1.2.3 built 2026-12-23 at 10:15:30, id 1798060355770, sha 0123456789abcdef',
    '',
  ].join('\n') });
  assert.deepEqual(r.findings, []);
});

test('a 555 number outside the reserved range is refused', () => {
  assert.deepEqual(rules(gateOn({ 'docs/p.md': ['call 415', '555', '1234\n'].join('-') })), ['unknown-phone docs/p.md']);
});

test('the settings name public addresses; nothing else passes', () => {
  const files = { 'docs/p.md': `${PHONE} ${EMAIL} ${ADDRESS}\n` };
  assert.deepEqual(gateOn(files, { publicContacts: [PHONE, EMAIL.toUpperCase(), '742 evergreen terrace.'] }).findings, []);
  assert.deepEqual(rules(gateOn(files, { publicContacts: [EMAIL] })), ['unknown-address docs/p.md', 'unknown-phone docs/p.md']);
});

test('an exception names the exact value and the exact file', () => {
  const files = { 'docs/p.md': `${PHONE} ${EMAIL}\n`, 'docs/q.md': `${EMAIL}\n` };
  const fakeAllow = [{ value: EMAIL, file: 'docs/p.md', reason: 'synthetic contact in a worked example' }];
  assert.deepEqual(rules(gateOn(files, { fakeAllow })), ['unknown-email docs/q.md', 'unknown-phone docs/p.md']);
});

test('a pattern, a folder or a missing reason is not an exception', () => {
  const bad = (e) => settingsFault({ fakeAllow: [e] }, 'settings');
  assert.match(bad({ value: '*@corp-mail.io', file: 'docs/p.md', reason: 'a pattern of values' }), /exact value/);
  assert.match(bad({ value: EMAIL, file: 'docs/**', reason: 'a whole folder here' }), /exact file/);
  assert.match(bad({ value: EMAIL, file: 'docs/', reason: 'a whole folder here' }), /exact file/);
  assert.match(bad({ value: EMAIL, file: 'docs/p.md', reason: 'short' }), /reason/);
  assert.match(bad({ value: EMAIL, file: 'docs/p.md', reason: 'a written reason', extra: 1 }), /only value, file and reason/);
  assert.equal(bad({ value: EMAIL, file: 'docs/p.md', reason: 'synthetic contact in a worked example' }), null);
  assert.match(settingsFault({ fakeAllow: 'x' }, 'settings'), /list/);
  assert.match(settingsFault({ publicContacts: [1] }, 'settings'), /publicContacts/);
});

test('an exception for a value on the private list is ignored', () => {
  const files = { 'docs/p.md': `${PRIVATE_EMAIL}\n` };
  const fakeAllow = [{ value: PRIVATE_EMAIL, file: 'docs/p.md', reason: 'claimed to be a synthetic contact' }];
  const plain = rules(gateOn(files));
  assert.ok(plain.includes('unknown-email docs/p.md') && plain.includes('private-word docs/p.md'), plain.join());
  assert.ok(rules(gateOn(files, { fakeAllow })).includes('private-word docs/p.md'));
  assert.deepEqual(rules(gateOn(files, { publicContacts: [PRIVATE_EMAIL] })).filter((x) => x.startsWith('private-word')), ['private-word docs/p.md']);
});

const CHAT = ['[12/31/24, 9:15:02 PM] Sam: hi', '[12/31/24, 9:15:40 PM] Lee: hello', '[12/31/24, 9:16:11 PM] Sam: ok', ''].join('\n');
const NOTE = '---\nname: a-note\ndescription: one line\nmetadata:\n  type: user\n---\n\nbody\n';
const SQLITE = Buffer.concat([Buffer.from('SQLite format 3\0'), Buffer.alloc(64)]);

test('message exports, notes files and databases are refused by content, whatever the file is called', () => {
  const dir = candidate([CLEAN], { git: false });
  write(dir, 'docs/log.txt', CHAT);
  write(dir, 'docs/mail.txt', 'From: a@example.com\nTo: b@example.com\nSubject: hi\n\nbody\n');
  write(dir, 'docs/slack.json', `${JSON.stringify([{ ['client_' + 'msg_id']: 'a', text: 'x' }, { ['client_' + 'msg_id']: 'b', text: 'y' }])}\n`);
  write(dir, 'docs/cards.txt', 'BEGIN:VCARD\nVERSION:3.0\nEND:VCARD\n');
  write(dir, 'docs/readme-two.md', NOTE);
  write(dir, 'docs/dump.txt', '-- MySQL dump 10.13\nCREATE TABLE t (a int);\n');
  write(dir, 'docs/rows.txt', 'INSERT INTO t VALUES (1);\nINSERT INTO t VALUES (2);\nINSERT INTO t VALUES (3);\n');
  fs.writeFileSync(path.join(dir, 'docs/data.png'), SQLITE);
  fs.writeFileSync(path.join(dir, 'docs/blob.dat'), SQLITE);
  const r = runGate(dir, gateOpts({ skipSelfCheck: true }));
  const got = rules(r).filter((x) => /^(message-export|private-notes|database-file) /.test(x));
  assert.deepEqual(got, ['database-file docs/blob.dat', 'database-file docs/data.png', 'database-file docs/dump.txt', 'database-file docs/rows.txt', 'message-export docs/cards.txt', 'message-export docs/log.txt', 'message-export docs/mail.txt', 'message-export docs/slack.json', 'private-notes docs/readme-two.md']);
});

test('message exports, notes files and databases are refused by file name', () => {
  const dir = candidate([CLEAN], { git: false });
  for (const f of ['docs/chat.db', 'docs/app.sqlite3', 'docs/WhatsApp Chat with Sam.txt', 'docs/inbox.mbox', 'docs/me.vcf', '.claude/projects/x/memory/a.md', 'MEMORY.md']) write(dir, f, 'x\n');
  const got = rules(runGate(dir, gateOpts({ skipSelfCheck: true }))).filter((x) => /^(message-export|private-notes|database-file) /.test(x));
  assert.deepEqual(got, ['database-file docs/app.sqlite3', 'database-file docs/chat.db', 'message-export docs/WhatsApp Chat with Sam.txt', 'message-export docs/inbox.mbox', 'message-export docs/me.vcf', 'private-notes .claude/projects/x/memory/a.md', 'private-notes MEMORY.md']);
});

test('ordinary prose, lists of links and a few INSERT lines are not exports', () => {
  const r = gateOn({ 'docs/ok.md': '# docs\n\n- [one](one.md)\n- [two](two.md)\n- [three](three.md)\n\nINSERT INTO t is how rows are added.\n---\nnot front matter\n' });
  assert.deepEqual(r.findings, []);
});

// ---- push mode

function pushWorld() {
  const base = mk('lgpush-');
  const remote = path.join(base, 'remote.git');
  sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const work = path.join(base, 'work'); fs.mkdirSync(work);
  sh(work, ['init', '-q', '-b', 'main']);
  write(work, 'README.md', '# project\n');
  sh(work, ['add', '-A'], OK_ID); sh(work, ['commit', '-q', '-m', 'first'], OK_ID);
  sh(work, ['push', '-q', remote, 'main']);
  const remoteSha = sh(work, ['rev-parse', 'HEAD']).trim();
  const push = (files, opts = {}) => {
    for (const [f, t] of Object.entries(files)) write(work, f, t);
    sh(work, ['add', '-A', '-f'], OK_ID); sh(work, ['commit', '-q', '-m', 'more'], OK_ID);
    const sha = sh(work, ['rev-parse', 'HEAD']).trim();
    const env = { ...process.env, SPILLPROOF_FINDINGS_DIR: mk('find-') };
    return runPush({ dir: work, lines: `refs/heads/main ${sha} refs/heads/main ${remoteSha}\n`, remote: 'origin', url: remote, opts: { privateListCommand: TEST_CMD, findingsDir: mk('find-'), ...OK_SET, ...opts }, env });
  };
  return { push, work };
}

test('a push refuses unknown contact details, exports, notes files and databases; its report holds rule, file and line and no found text', () => {
  const w = pushWorld();
  const r = w.push({ 'docs/a.md': `${PHONE}\n${EMAIL}\n${ADDRESS}\n`, 'docs/log.txt': CHAT, 'docs/n.md': NOTE, 'docs/rows.txt': 'INSERT INTO t VALUES (1);\nINSERT INTO t VALUES (2);\nINSERT INTO t VALUES (3);\n', 'docs/app.db': SQLITE });
  assert.deepEqual([...new Set(r.findings.map((f) => f.rule))].sort(), ['database-file', 'message-export', 'private-notes', 'unknown-address', 'unknown-email', 'unknown-phone']);
  const text = pushReport(r).join('\n');
  for (const s of ['Evergreen', 'corp-mail']) assert.ok(!text.includes(s), `report names ${s}`);
  assert.match(text, /refused: unknown-email x1/);
  assert.match(text, /at unknown-email history:[0-9a-f]{8}:docs\/a\.md:\d+/);
});

test('a binary database a push adds is refused by its first bytes', () => {
  const w = pushWorld();
  fs.writeFileSync(path.join(w.work, 'blob.dat'), SQLITE);
  const r = w.push({ 'src/a.mjs': 'export const a = 1;\n' });
  assert.deepEqual(r.findings.map((f) => f.rule), ['database-file']);
});

test('a push with standard fakes and the settings exception passes', () => {
  const w = pushWorld();
  const r = w.push({ 'docs/a.md': `a@example.com ${EMAIL}\n`, 'docs/b.md': 'call 415-555-0150\n' }, { fakeAllow: [{ value: EMAIL, file: 'docs/a.md', reason: 'synthetic contact in a worked example' }] });
  assert.deepEqual(r.findings, [], pushReport(r).join('\n'));
  assert.equal(r.pass, true);
});

test('a push with no private list command is stopped, and says how to set one', () => {
  const w = pushWorld();
  const r = w.push({ 'src/a.mjs': 'export const a = 1;\n' }, { privateListCommand: '' });
  assert.equal(r.pass, false);
  assert.match(pushReport(r).join('\n'), /no private list is set/);
  assert.equal(r.scanned, 0);
});

test('the frozen test list file itself is untouched by these tests', () => assert.ok(fs.existsSync(TEST_LIST)));

test('a code file with INSERT queries and an SVG with path numbers are not exports or phone numbers', () => {
  const q = 'const a = "INSERT INTO t VALUES (1)";\n'.repeat(3);
  const seg = ['415', '555', '1234'].join(' ');
  const svg = `<svg><path d="M ${seg} L ${seg}"/></svg>\n`;
  const r = gateOn({ 'src/db.mjs': q, 'assets/icon.svg': svg });
  assert.deepEqual(r.findings, []);
});
