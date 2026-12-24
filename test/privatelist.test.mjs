import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadWordlist, lineHits } from '../src/wordlist.mjs';
import { runGate } from '../src/gate.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, sh, candidate, gateOpts, CLEAN, GIT_ENV } from './helpers.mjs';

// Every value below is made up.
const MARKER = 'MADE-UP-NOTES-MARK';
const TERMS = {
  email: 'qvx.zork@madeup-mail.invalid',
  phone: ['+1 (555)', '013-7788'].join(' '),
  address: '7 Blorptwist Quay',
  family: 'Quillon Vexmar',
  friend: 'Drazzle Pomfreyquint',
  astrology: 'Wuzzleton',
  project: 'Flarnix-Atlas',
  marker: MARKER,
};

function sources() {
  const base = mk('src-');
  const home = path.join(base, 'home'); const mem = path.join(base, 'memory');
  fs.mkdirSync(home); fs.mkdirSync(mem);
  fs.writeFileSync(path.join(home, '.gitconfig'), '[user]\n\tname = Zyx Qwertyuiop\n');
  fs.writeFileSync(path.join(mem, 'notes.md'), [
    '---', 'name: notes', '---',
    `- email: ${TERMS.email}`,
    `- family: ${TERMS.family}, Brannoc Vexmar`,
    `- astrology: 1991-02-03, ${TERMS.astrology}, Gribnor rising`,
    `- project: ${TERMS.project}`,
    '- unrelated: ignoredvalueqq',
    '',
  ].join('\n'));
  fs.writeFileSync(path.join(base, 'contacts.vcf'), [
    'BEGIN:VCARD', 'VERSION:3.0', `FN:${TERMS.friend}`,
    `TEL;TYPE=CELL:${TERMS.phone}`, 'ADR;TYPE=HOME:;;7 Blorptwist Quay;Zannyvale;;00000;', 'END:VCARD', '',
  ].join('\n'));
  return { base, home, mem, contacts: path.join(base, 'contacts.vcf') };
}

function run(s, out, extraEnv = {}, extraArgs = ['--marker', MARKER]) {
  const args = [path.join(ROOT, 'bin', 'write-privatelist.mjs'), '--memory-dir', s.mem, '--contacts-file', s.contacts, ...extraArgs];
  return spawnSync(process.execPath, args, { env: { ...GIT_ENV, HOME: s.home, ...(out ? { SPILLPROOF_PRIVATE_LIST: out } : {}), ...extraEnv }, encoding: 'utf8' });
}

test('list command writes a mode-600 plain list at the configured path and prints only a count', () => {
  const s = sources(); const out = path.join(mk('priv-'), 'sub', 'private.txt');
  const r = run(s, out);
  assert.equal(r.status, 0);
  assert.match(r.stdout.trim(), /^private list written: count=\d+$/);
  assert.equal(r.stderr, '');
  assert.equal(fs.statSync(out).mode & 0o777, 0o600);
  const lines = fs.readFileSync(out, 'utf8').split('\n');
  for (const t of ['qvx.zork@madeup-mail.invalid', ['1555', '0137788'].join(''), ['555', '013', '7788'].join(' '), '7 Blorptwist Quay', 'Zannyvale', 'Quillon Vexmar', 'Brannoc Vexmar', 'Drazzle Pomfreyquint', 'Wuzzleton', 'Flarnix-Atlas', 'Zyx Qwertyuiop', MARKER]) assert.ok(lines.includes(t), t);
  assert.ok(!lines.includes('ignoredvalueqq'));
});

test('list command refuses a path inside any repository and writes nothing', () => {
  const s = sources(); const repo = candidate([CLEAN]);
  for (const out of [path.join(repo, 'private.txt'), path.join(repo, 'docs', 'new', 'private.txt')]) {
    const r = run(s, out);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /inside a repository/);
    assert.ok(!fs.existsSync(out));
  }
  assert.equal(run(s, null).status, 2);   // no path configured
});

test('a planted term from each category fails the scan in the tree and in history; the clean tree passes', () => {
  const s = sources(); const dir = mk('priv-'); const plain = path.join(dir, 'private.txt'); const hashed = path.join(dir, 'w.hashes');
  assert.equal(run(s, plain).status, 0);
  const b = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--out', hashed, '--extra-file', plain], { env: { ...GIT_ENV, HOME: s.home }, encoding: 'utf8' });
  assert.equal(b.status, 0);
  assert.ok(!fs.readFileSync(hashed, 'utf8').toLowerCase().includes('wuzzleton'));
  const opts = () => gateOpts({ noRealWordlist: false, wordlist: hashed });

  const clean = candidate([CLEAN]);
  const cr = runGate(clean, opts());
  assert.deepEqual(cr.findings, []);
  assert.equal(cr.pass, true);

  const tree = mk('tree-'); fs.cpSync(CLEAN, tree, { recursive: true });
  for (const [k, v] of Object.entries(TERMS)) fs.writeFileSync(path.join(tree, 'docs', `tree-${k}.md`), `see ${v} here\n`);
  const repo = candidate([tree]);
  for (const [k, v] of Object.entries(TERMS)) fs.writeFileSync(path.join(repo, 'docs', `old-${k}.md`), `see ${v} here\n`);
  sh(repo, ['add', '-A']); sh(repo, ['commit', '-q', '-m', 'old notes']);
  for (const k of Object.keys(TERMS)) sh(repo, ['rm', '-q', `docs/old-${k}.md`]);
  sh(repo, ['commit', '-q', '-m', 'drop']);
  const res = runGate(repo, opts());
  assert.equal(res.pass, false);
  const f = res.findings.filter((x) => x.rule === 'private-word');
  for (const k of Object.keys(TERMS)) {
    assert.ok(f.some((x) => x.file === `docs/tree-${k}.md`), `tree ${k}`);
    assert.ok(f.some((x) => x.file.startsWith('history:') && x.file.endsWith(`docs/old-${k}.md`)), `history ${k}`);
  }
});

// Builds the plain and hashed lists from s, then runs the gate on a tree holding `line`; returns the plain list's lines and the private-word findings.
function gateOnLine(s, line) {
  const dir = mk('priv-'); const plain = path.join(dir, 'private.txt'); const hashed = path.join(dir, 'w.hashes');
  assert.equal(run(s, plain).status, 0);
  assert.equal(spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--out', hashed, '--extra-file', plain], { env: { ...GIT_ENV, HOME: s.home }, encoding: 'utf8' }).status, 0);
  const tree = mk('tree-'); fs.cpSync(CLEAN, tree, { recursive: true });
  fs.writeFileSync(path.join(tree, 'docs', 'note.md'), `${line}\n`);
  const res = runGate(candidate([tree]), gateOpts({ noRealWordlist: false, wordlist: hashed }));
  return { lines: fs.readFileSync(plain, 'utf8').split('\n'), hits: res.findings.filter((x) => x.rule === 'private-word' && x.file === 'docs/note.md') };
}

// Every word of this made-up address is ordinary, short or all digits, so only the four-word phrase can match.
const LONG_ADDRESS = ['742', 'Maple', 'Garden', 'Lane'].join(' ');

test('a four-word address on the private list is flagged by the gate', () => {
  const s = sources();
  fs.appendFileSync(path.join(s.mem, 'notes.md'), `- address: ${LONG_ADDRESS}\n`);
  const { lines, hits } = gateOnLine(s, `ship it to ${LONG_ADDRESS.toLowerCase()}, please`);
  assert.ok(lines.includes(LONG_ADDRESS));
  assert.equal(hits.length, 1);
});

test('a grouped, folded Contacts card is imported whole and its address is flagged', () => {
  const s = sources();
  fs.writeFileSync(s.contacts, [
    'BEGIN:VCARD', 'VERSION:3.0', 'FN:Drazzle Pomfr', ' eyquint',
    'item1.ADR;type=HOME;type=pref:;;742 Maple Gar', '\tden Lane;Zannyvale;;00000;', 'item1.X-ABLabel:_$!<Home>!$_', 'END:VCARD', '',
  ].join('\r\n'));
  const { lines, hits } = gateOnLine(s, `ship it to ${LONG_ADDRESS}`);
  for (const t of ['Drazzle Pomfreyquint', LONG_ADDRESS, 'Zannyvale']) assert.ok(lines.includes(t), t);
  assert.ok(!lines.some((t) => /X-ABLabel|Home>/.test(t)));
  assert.equal(hits.length, 1);
});

test('the hashed list matches the exact marker token, in any case and inside a comment', () => {
  const s = sources(); const dir = mk('priv-'); const plain = path.join(dir, 'private.txt'); const hashed = path.join(dir, 'w.hashes');
  assert.equal(run(s, plain).status, 0);
  assert.equal(spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--out', hashed, '--extra-file', plain], { env: { ...GIT_ENV, HOME: s.home }, encoding: 'utf8' }).status, 0);
  const l = loadWordlist(hashed);
  assert.ok(lineHits(l, `<!-- ${MARKER} -->`));
  assert.ok(lineHits(l, MARKER.toLowerCase()));
  assert.ok(!lineHits(l, 'nothing to see here'));
  assert.ok(!lineHits(l, 'PLAIN-MADE-UP-TOKEN'));
  const custom = run(s, path.join(dir, 'c.txt'), {}, ['--marker', 'MADE-UP-MARK']);
  assert.equal(custom.status, 0);
  const text = fs.readFileSync(path.join(dir, 'c.txt'), 'utf8').split('\n');
  assert.ok(text.includes('MADE-UP-MARK') && !text.includes(MARKER));
  const none = run(s, path.join(dir, 'n.txt'), {}, []);
  assert.equal(none.status, 0);
  assert.ok(!fs.readFileSync(path.join(dir, 'n.txt'), 'utf8').split('\n').some((t) => /MARK/.test(t)), 'no marker is built in');
});

test('the builder takes words, not comments or search patterns, from an extra file', () => {
  const dir = mk('extra-'); const plain = path.join(dir, 'terms.txt'); const out = path.join(dir, 'list.hashes');
  fs.writeFileSync(plain, '# the zqxquokka owner holds these\nzqxzebra\n(?<!public)zqxwombat\n');
  const b = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--out', out, '--extra-file', plain], { env: { ...GIT_ENV, HOME: dir }, encoding: 'utf8' });
  assert.equal(b.status, 0, b.stderr);
  const l = loadWordlist(out);
  assert.equal(lineHits(l, 'a zqxzebra table'), true);
  assert.equal(lineHits(l, 'the zqxquokka owner holds these'), false);
  assert.equal(lineHits(l, 'publiczqxwombat'), false);
});
