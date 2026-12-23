import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runGate } from '../src/gate.mjs';
import { makeTextScanner } from '../src/content.mjs';
import { imageMetadata } from '../src/images.mjs';
import { verifyFrozen, ROOT, FROZEN_DIRS } from '../src/selfcheck.mjs';
import { plantedLeakCheck } from '../src/plantcheck.mjs';
import { mk, sh, candidate, gateOpts, fixturePack, REAL_PACK, CLEAN, leaks, leakDir, OK_ID, GIT_ENV } from './helpers.mjs';

const SECRETS = ['AKIAQ7ZXKD4MWPLN3RTB', 'ghp_Zq8Lm2Xv5Rt9Kb3Nw7Yc1Hd4Fs6Gj0PaE2Uo', 'MIIBOgIBAAJBAKj34', 'fakeperson-fixture', 'zqxfakeprivateword', 'Fake Person', 'fake.person.fake', 'Fake Author'];
const noMatchText = (obj) => { const s = JSON.stringify(obj); for (const x of SECRETS) assert.ok(!s.includes(x), 'output carried match text'); };

function buildLeak(name) {
  const dir = leakDir(name);
  const idf = path.join(dir, 'identity.json');
  const id = fs.existsSync(idf) ? JSON.parse(fs.readFileSync(idf, 'utf8')) : OK_ID;
  return candidate([CLEAN, path.join(dir, 'tree')], { id });
}

test('exactly 9 planted leaks exist', () => assert.equal(leaks().length, 9));

test('frozen fixtures are intact', () => assert.deepEqual(verifyFrozen(), []));

// The one test that runs the nine planted leaks in process: the self-check's own loop (each leak finds its
// expected rule, nine distinct rule ids, the clean tree passes), with every finding checked for shape and match text.
test('gate catches the nine planted leaks; findings carry only rule, file and line', () => {
  let runs = 0;
  const gate = (dir, o) => {
    const res = runGate(dir, { ...o, packList: fixturePack }); runs++;
    for (const f of res.findings) assert.deepEqual(Object.keys(f).sort(), ['file', 'line', 'rule']);
    noMatchText(res);
    return res;
  };
  const res = plantedLeakCheck({ gate });
  assert.equal(res.ok, true, JSON.stringify(res.problems));
  assert.equal(res.fixtures, 9);
  assert.equal(res.distinctRules, 9);
  assert.equal(runs, 10);
});

test('clean tree passes (git repo)', () => {
  const res = runGate(candidate([CLEAN]), gateOpts());
  assert.deepEqual(res.findings, []);
  assert.equal(res.pass, true);
});

test('clean tree passes (plain tarball directory, no git)', () => {
  const res = runGate(candidate([CLEAN], { git: false }), gateOpts());
  assert.deepEqual(res.findings, []);
  assert.ok(res.notes.some((n) => /history checks skipped/.test(n)));
});

test('findings file is mode 600 and carries no gitleaks match text', () => {
  const o = gateOpts();
  runGate(buildLeak('01-aws-key'), o);
  const files = fs.readdirSync(o.findingsDir);
  assert.ok(files.length >= 2);
  for (const f of files) {
    const p = path.join(o.findingsDir, f);
    assert.equal(fs.statSync(p).mode & 0o777, 0o600, f);
    assert.ok(!fs.readFileSync(p, 'utf8').includes('AKIAQ7ZXKD4MWPLN3RTB'), 'raw secret in findings file');
  }
});

test('a secret removed in a later commit is still found in history', () => {
  const dir = candidate([CLEAN, path.join(leakDir('01-aws-key'), 'tree')]);
  sh(dir, ['rm', '-q', 'src/cloud.mjs']); sh(dir, ['commit', '-q', '-m', 'remove']);
  const res = runGate(dir, gateOpts());
  assert.ok(res.findings.some((f) => f.rule === 'aws-access-token' && f.file.startsWith('history:')));
  assert.ok(!res.findings.some((f) => !f.file.startsWith('history:') && f.rule === 'aws-access-token'));
});

test('a committed refused path deleted only on disk is a finding', () => {
  const dir = candidate([CLEAN, path.join(leakDir('01-aws-key'), 'tree')]);
  fs.rmSync(path.join(dir, 'src', 'cloud.mjs'));
  const res = runGate(dir, gateOpts());
  assert.ok(res.findings.some((f) => f.rule === 'worktree-differs' && f.file === 'src/cloud.mjs' && f.line === 0));
  assert.equal(res.pass, false);
});

test('a committed file edited only on disk is a finding', () => {
  const dir = candidate([CLEAN]);
  fs.appendFileSync(path.join(dir, 'README.md'), 'edit\n');
  const res = runGate(dir, gateOpts());
  assert.ok(res.findings.some((f) => f.rule === 'worktree-differs' && f.file === 'README.md'));
});

test('a failed git status call is a finding, never a pass', () => {
  const dir = candidate([CLEAN], { git: false });
  fs.mkdirSync(path.join(dir, '.git'));
  const res = runGate(dir, gateOpts());
  assert.ok(res.findings.some((f) => f.rule === 'git-status-failed'));
  assert.equal(res.pass, false);
});

test('inline gitleaks:allow and a candidate gitleaks config cannot hide a secret', () => {
  const dir = candidate([CLEAN], { git: false });
  fs.writeFileSync(path.join(dir, 'src', 'k.mjs'), "export const k = 'AKIAQ7ZXKD4MWPLN3RTB'; // gitleaks:allow\n");
  fs.writeFileSync(path.join(dir, '.gitleaks.toml'), '[allowlist]\npaths = [".*"]\n');
  const res = runGate(dir, gateOpts());
  assert.ok(res.findings.some((f) => f.rule === 'aws-access-token' && f.file === 'src/k.mjs'));
});

test('identity: any non-allowed author, committer or trailer is flagged; configured ones pass', () => {
  const bad = { name: 'Some Body', email: 'some.body@example.invalid' };
  const dir = candidate([CLEAN], { id: bad });
  assert.ok(runGate(dir, gateOpts()).findings.some((f) => f.rule === 'identity'));
  const cfg = runGate(dir, gateOpts({ allowedNames: [bad.name], allowedEmails: [bad.email] }));
  assert.ok(!cfg.findings.some((f) => f.rule === 'identity'));
  const t = candidate([CLEAN]);
  fs.writeFileSync(path.join(t, 'a.md'), 'x\n'); sh(t, ['add', '-A']); sh(t, ['commit', '-q', '-m', 'x\n\nCo-Authored-By: Other <other@example.invalid>']);
  assert.ok(runGate(t, gateOpts()).findings.some((f) => f.rule === 'identity-trailer'));
});

test('identity with no allowed set: an email that hides the person passes; a personal email is flagged, in a trailer too', () => {
  const open = { allowedNames: undefined, allowedEmails: undefined };
  assert.ok(!runGate(candidate([CLEAN], { id: { name: 'Any Name', email: 'any-name@users.noreply.github.com' } }), gateOpts(open)).findings.some((f) => f.rule.startsWith('identity')));
  const dir = candidate([CLEAN], { id: { name: 'Any Name', email: 'any.name@madeup-mail.com' } });
  assert.ok(runGate(dir, gateOpts(open)).findings.some((f) => f.rule === 'identity'));
  const t = candidate([CLEAN], { id: { name: 'Any Name', email: 'noreply@example.org' } });
  fs.writeFileSync(path.join(t, 'a.md'), 'x\n'); sh(t, ['add', '-A']); sh(t, ['commit', '-q', '-m', 'x\n\nCo-Authored-By: Other <other@madeup-mail.com>']);
  const res = runGate(t, gateOpts(open));
  assert.ok(res.findings.some((f) => f.rule === 'identity-trailer'));
  assert.ok(!res.findings.some((f) => f.rule === 'identity'));
});

test('identity: a trailer with an allowed name and a non-allowed email is flagged', () => {
  const t = candidate([CLEAN]);
  fs.writeFileSync(path.join(t, 'a.md'), 'x\n'); sh(t, ['add', '-A']); sh(t, ['commit', '-q', '-m', 'x\n\nCo-Authored-By: test-bot <other@example.invalid>']);
  assert.ok(runGate(t, gateOpts()).findings.some((f) => f.rule === 'identity-trailer'));
});

test('identity: a trailer with a non-allowed name and an allowed email is flagged', () => {
  const t = candidate([CLEAN]);
  fs.writeFileSync(path.join(t, 'a.md'), 'x\n'); sh(t, ['add', '-A']); sh(t, ['commit', '-q', '-m', 'x\n\nCo-Authored-By: Other <test-bot@users.noreply.github.com>']);
  assert.ok(runGate(t, gateOpts()).findings.some((f) => f.rule === 'identity-trailer'));
});

test('allowlist rules: dotfiles, secrets, other lockfiles, binaries, unknown types', () => {
  const dir = candidate([CLEAN], { git: false });
  for (const f of ['.DS_Store', '.npmrc', 'cert.pem', 'server.key', 'dump.sql', 'yarn.lock', 'blob.bin', 'data.csv', 'secrets/a.md']) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), 'x\n');
  }
  const res = runGate(dir, gateOpts());
  const by = (f) => res.findings.filter((x) => x.file === f).map((x) => x.rule);
  assert.ok(by('.DS_Store').includes('disallowed-file'));
  assert.ok(by('.npmrc').includes('secret-file'));
  assert.ok(by('cert.pem').includes('secret-file') && by('server.key').includes('secret-file'));
  assert.ok(by('dump.sql').includes('disallowed-file') && by('blob.bin').includes('disallowed-file') && by('data.csv').includes('disallowed-file'));
  assert.ok(by('yarn.lock').includes('other-lockfile'));
  assert.ok(by('secrets/a.md').includes('disallowed-dir'));
});

test('path rules: placeholder home paths pass, real-looking ones and private hosts fail; pattern file works', () => {
  const dir = candidate([CLEAN], { git: false });
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), 'cd /Users/you/project and /home/user/x\n');
  assert.deepEqual(runGate(dir, gateOpts()).findings, []);
  fs.writeFileSync(path.join(dir, 'docs', 'b.md'), `ssh build-box.local\nip ${['192', '168', '1', '20'].join('.')}\nsee acme-internal-repo\n`);
  const pf = path.join(mk('pat-'), 'p.txt'); fs.writeFileSync(pf, '# private repos\nacme-internal-repo\n');
  const rules = runGate(dir, gateOpts({ patternFile: pf })).findings.map((f) => f.rule);
  for (const r of ['hostname', 'private-ip', 'private-pattern']) assert.ok(rules.includes(r), r);
});

test('a configured pattern file that cannot be read fails the gate, naming the check by role only', () => {
  const dir = candidate([CLEAN], { git: false });
  const pf = path.join(mk('pat-'), 'zqxmissing-patterns.txt');
  const res = runGate(dir, gateOpts({ patternFile: pf }));
  assert.equal(res.pass, false);
  assert.deepEqual(res.findings, [{ rule: 'pattern-file-unreadable', file: 'pattern-file', line: 0 }]);
  assert.ok(!JSON.stringify(res).includes('zqxmissing'), 'finding or note carried the pattern file path');
});

test('a pattern line that does not compile fails the gate with its line number; the other lines still run', () => {
  const dir = candidate([CLEAN], { git: false });
  fs.writeFileSync(path.join(dir, 'docs', 'b.md'), 'see acme-internal-repo\n');
  const pf = path.join(mk('pat-'), 'p.txt'); fs.writeFileSync(pf, '# private repos\nacme-internal-repo\nzqx(unclosed\n');
  const res = runGate(dir, gateOpts({ patternFile: pf }));
  assert.equal(res.pass, false);
  assert.ok(res.findings.some((f) => f.rule === 'pattern-invalid' && f.file === 'pattern-file' && f.line === 3), JSON.stringify(res.findings));
  assert.ok(res.findings.some((f) => f.rule === 'private-pattern' && f.file === 'docs/b.md'));
  assert.ok(!JSON.stringify(res).includes('zqx(unclosed') && !JSON.stringify(res).includes(pf));
});

test('private-ip: addresses in the four private ranges hit; version strings, longer dotted numbers and the standard range names pass', () => {
  const scan = makeTextScanner();
  const hit = (t) => scan(t).includes('private-ip');
  // Addresses are built from parts so that this file does not trip the gate it tests.
  const ip = (...o) => o.join('.');
  for (const t of [`host ${ip(10, 0, 4, 7)}`, `ip=${ip(10, 255, 255, 255)}.`, `(${ip(169, 254, 1, 1)})`, `x ${ip(172, 16, 0, 1)}`, `x ${ip(172, 31, 9, 9)}`, `ip ${ip(192, 168, 1, 20)}`, `net ${ip(10, 0, 0, 0)}/9`, `net ${ip(192, 168, 1, 0)}/24`]) assert.ok(hit(t), t);
  for (const r of ['10.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.168.0.0/16']) assert.ok(!hit(`ranges ${r}, more`), r);
  for (const t of ['1.10.0.1', '1.10.0.1.5', '10.0.0.1.2', 'v10.0.0.1.2', '10.0.0.256', '10.0.0', '169.254.1', '1169.254.1.1', 'host 11.0.4.7', 'x 172.32.0.1']) assert.ok(!hit(t), t);
});

test('image metadata: png tEXt, jpg COM, svg metadata are flagged; exiftool absence is reported', () => {
  const dir = candidate([CLEAN], { git: false });
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xfe, 0x00, 0x08]), Buffer.from('FAKE12'), Buffer.from([0xff, 0xd9])]);
  fs.writeFileSync(path.join(dir, 'images', 'a.jpg'), jpg);
  fs.writeFileSync(path.join(dir, 'images', 'b.svg'), '<svg xmlns="http://www.w3.org/2000/svg">\n<metadata><dc:creator>FAKE</dc:creator></metadata></svg>\n');
  const res = runGate(dir, gateOpts());
  const im = res.findings.filter((f) => f.rule === 'image-metadata').map((f) => f.file);
  assert.ok(im.includes('images/a.jpg') && im.includes('images/b.svg'));
  assert.ok(!im.includes('images/logo.png') && !im.includes('images/logo.svg'));
  assert.ok(res.notes.some((n) => /^image metadata:/.test(n)));
});

const riffChunk = (type, body) => { const h = Buffer.alloc(8); h.write(type, 0, 'latin1'); h.writeUInt32LE(body.length, 4); return Buffer.concat([h, body, Buffer.alloc(body.length & 1)]); };
const webp = (...chunks) => { const body = Buffer.concat([Buffer.from('WEBP'), ...chunks]); const h = Buffer.alloc(8); h.write('RIFF'); h.writeUInt32LE(body.length, 4); return Buffer.concat([h, body]); };

test('image metadata without exiftool: a late WebP EXIF chunk and a JPEG named .png are flagged; a .png of unknown bytes is a binary file', () => {
  const dir = candidate([CLEAN], { git: false });
  const late = webp(riffChunk('VP8 ', Buffer.alloc(70000)), riffChunk('EXIF', Buffer.from('Exif\0\0GPSLatitude FAKE')));
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x12]), Buffer.from('Exif\0\0GPS FAKE12'), Buffer.from([0xff, 0xd9])]);
  const files = { 'images/late.webp': late, 'images/photo.png': jpg, 'images/odd.png': Buffer.from([0, 1, 2, 3, 4, 5, 6, 7, 8]) };
  for (const [f, b] of Object.entries(files)) fs.writeFileSync(path.join(dir, f), b);
  assert.ok(imageMetadata(path.join(dir, 'images/late.webp'), 'webp').length > 0, 'built-in reader finds the late WebP chunk');
  assert.ok(imageMetadata(path.join(dir, 'images/photo.png'), 'png').length > 0, 'built-in reader finds the JPEG named .png');
  assert.equal(imageMetadata(path.join(dir, 'images/odd.png'), 'png'), null);
  const res = runGate(dir, gateOpts());
  const by = (f) => res.findings.filter((x) => x.file === f).map((x) => x.rule);
  assert.ok(by('images/late.webp').includes('image-metadata'));
  assert.ok(by('images/photo.png').includes('image-metadata'));
  assert.ok(by('images/odd.png').includes('binary-file'));
  assert.ok(!by('images/logo.png').includes('binary-file') && !by('images/logo.svg').includes('binary-file'));
});

test('image metadata: a WebP chunk size past the end of the file ends the walk with no crash', () => {
  const dir = mk('webp-');
  const bad = webp(riffChunk('VP8 ', Buffer.alloc(16)));
  bad.writeUInt32LE(0xffffffff, 16);
  const f = path.join(dir, 'bad.webp'); fs.writeFileSync(f, bad);
  assert.deepEqual(imageMetadata(f, 'webp'), []);
  const cut = webp(riffChunk('EXIF', Buffer.from('Exif\0\0GPS FAKE')));
  cut.writeUInt32LE(0xfffffff0, 16);
  fs.writeFileSync(f, cut);
  assert.equal(imageMetadata(f, 'webp').length, 1);
});

test('tarball: no files field is flagged; untracked-but-listed file is flagged', () => {
  const a = candidate([CLEAN], { git: false });
  const pkg = JSON.parse(fs.readFileSync(path.join(a, 'package.json'), 'utf8')); delete pkg.files;
  fs.writeFileSync(path.join(a, 'package.json'), JSON.stringify(pkg));
  assert.ok(runGate(a, gateOpts(REAL_PACK)).findings.some((f) => f.rule === 'tarball-no-files-field'));
  const b = candidate([CLEAN]);
  fs.writeFileSync(path.join(b, '.gitignore'), 'node_modules\nsrc/local.mjs\n'); sh(b, ['add', '-A']); sh(b, ['commit', '-q', '-m', 'ignore']);
  fs.writeFileSync(path.join(b, 'src', 'local.mjs'), 'export const x = 1;\n');
  assert.ok(runGate(b, gateOpts(REAL_PACK)).findings.some((f) => f.rule === 'tarball-untracked' && f.file === 'src/local.mjs'));
});

test('self-check fails when a frozen fixture changes, is removed, or one is added', () => {
  const copy = mk('root-');
  for (const d of [...FROZEN_DIRS]) if (fs.existsSync(path.join(ROOT, d))) fs.cpSync(path.join(ROOT, d), path.join(copy, d), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'fixtures.sha256'), path.join(copy, 'fixtures.sha256'));
  assert.deepEqual(verifyFrozen(copy), []);
  fs.appendFileSync(path.join(copy, 'fixtures/leaks/04-home-path/tree/docs/setup.md'), 'edit\n');
  const res = runGate(candidate([CLEAN]), gateOpts({ root: copy }));
  assert.equal(res.pass, false);
  assert.ok(res.findings.some((f) => f.rule === 'fixture-hash' && f.file.includes('04-home-path')));
  fs.writeFileSync(path.join(copy, 'fixtures/leaks/10-extra.txt'), 'x');
  assert.ok(verifyFrozen(copy).some((p) => p.includes('10-extra')));
});

test('CLI: nonzero exit on a finding, zero on clean, stdout carries only rule/file/line', () => {
  const bin = path.join(ROOT, 'bin', 'spillproof.mjs');
  const run = (dir) => spawnSync(process.execPath, [bin, dir, '--json', '--allow-no-wordlist'], { env: { ...GIT_ENV, SPILLPROOF_FINDINGS_DIR: mk('find-'), SPILLPROOF_WORDLIST: '/nonexistent' }, encoding: 'utf8' });
  const bad = run(buildLeak('01-aws-key'));
  assert.equal(bad.status, 1);
  assert.equal(JSON.parse(bad.stdout).pass, false);
  noMatchText(bad.stdout); noMatchText(bad.stderr);
  const ok = run(candidate([CLEAN]));
  assert.equal(ok.status, 0, ok.stdout);
  assert.equal(JSON.parse(ok.stdout).pass, true);
});
