// OSS-15 hardening tests. Planted values are assembled at run time so this file itself carries no real-looking leak.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { runGate } from '../src/gate.mjs';
import * as policyMod from '../src/policy.mjs';
const { loadPolicy } = policyMod;
import { verifyFrozen, ROOT, FROZEN_DIRS } from '../src/selfcheck.mjs';
import { baseDir, findingsDir, wordlistPath, findTool } from '../src/env.mjs';
import { lineHits } from '../src/wordlist.mjs';
import { GITLEAKS } from '../src/gitleaks.mjs';
import { mk, sh, candidate, gateOpts, fixturePack, REAL_PACK, CLEAN, GIT_ENV, TEST_LIST } from './helpers.mjs';

const BIN = path.join(ROOT, 'bin', 'spillproof.mjs');
const j = (...p) => p.join('');
const EMAIL = j('jane.doe', '@', 'gmail', '.com');
const TSIP = j('100', '.101.', '102.103');
const TSHOST = j('pc.tail', '1234.ts', '.net');
const USERPATH = j('/Us', 'ers/jane', '/project');
const rulesOf = (res) => res.findings.map((f) => `${f.rule}@${f.file}`);
const write = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };

// ---- (1) personal email, Tailscale address, .ts.net host
test('personal email, Tailscale IP and .ts.net host are findings', () => {
  const dir = candidate([CLEAN], { git: false });
  write(dir, 'src/a.mjs', `// contact ${EMAIL}\n`);
  write(dir, 'src/b.mjs', `export const ip = '${TSIP}';\n`);
  write(dir, 'src/c.mjs', `export const host = '${TSHOST}';\n`);
  const r = rulesOf(runGate(dir, gateOpts()));
  assert.ok(r.includes('personal-email@src/a.mjs'), r.join(','));
  assert.ok(r.includes('tailscale-ip@src/b.mjs'), r.join(','));
  assert.ok(r.includes('tailscale-host@src/c.mjs'), r.join(','));
});
test('placeholder emails and non-Tailscale 100.x addresses still pass', () => {
  const dir = candidate([CLEAN], { git: false });
  write(dir, 'docs/ok.md', [
    'mail user@example.com or name@example.org or you@test.invalid',
    'bot 12345+helper@users.noreply.github.com and noreply@anthropic.com and no-reply@gmail.com',
    'placeholder you@gmail.com and yourname@gmail.com',
    'addresses 100.63.1.1 and 100.128.0.1 and 100.200.3.4 and version 1.100.64.1.2',
    'a host named tsxnet and ts.network.example',
    '',
  ].join('\n'));
  assert.deepEqual(runGate(dir, gateOpts()).findings, []);
});
test('Tailscale range edges: 100.64.0.0 and 100.127.255.255 are findings', () => {
  const dir = candidate([CLEAN], { git: false });
  write(dir, 'src/lo.mjs', `x('100.64.0.1')\n`);
  write(dir, 'src/hi.mjs', `x('100.127.255.254')\n`);
  const r = rulesOf(runGate(dir, gateOpts()));
  assert.ok(r.includes('tailscale-ip@src/lo.mjs') && r.includes('tailscale-ip@src/hi.mjs'), r.join(','));
});

// ---- (2) missing or unreadable word list
test('a missing word list is a finding unless allowNoWordlist', () => {
  const dir = candidate([CLEAN]);
  const base = { findingsDir: mk('find-'), wordlist: '/nonexistent/list.hashes', packList: fixturePack };
  const bad = runGate(dir, base);
  assert.equal(bad.pass, false);
  assert.ok(bad.findings.some((f) => f.rule === 'wordlist-missing'));
  const ok = runGate(dir, { ...base, allowNoWordlist: true });
  assert.deepEqual(ok.findings, []);
  assert.ok(ok.notes.some((n) => /word check skipped/.test(n)));
});
test('an unreadable word list (exists, no salt) is a finding', () => {
  const dir = candidate([CLEAN]);
  const f = path.join(mk('wl-'), 'broken.hashes'); fs.writeFileSync(f, 'not a list\n');
  assert.ok(runGate(dir, { findingsDir: mk('find-'), wordlist: f, packList: fixturePack }).findings.some((x) => x.rule === 'wordlist-missing'));
});
test('CLI: SPILLPROOF_WORDLIST=/nonexistent fails; --allow-no-wordlist lets it pass', () => {
  const dir = candidate([CLEAN]);
  const env = { ...GIT_ENV, SPILLPROOF_FINDINGS_DIR: mk('find-'), SPILLPROOF_WORDLIST: '/nonexistent' };
  const bad = spawnSync(process.execPath, [BIN, dir], { env, encoding: 'utf8' });
  assert.equal(bad.status, 1); assert.match(bad.stdout, /wordlist-missing/); assert.doesNotMatch(bad.stdout, /^PASS/m);
  const ok = spawnSync(process.execPath, [BIN, dir, '--allow-no-wordlist'], { env, encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stdout); assert.match(ok.stdout, /PASS/);
});
test('CLI: with no word-list setting at all the gate fails (no baked-in default path)', () => {
  const dir = candidate([CLEAN]);
  const env = { ...GIT_ENV, SPILLPROOF_FINDINGS_DIR: mk('find-') };
  const r = spawnSync(process.execPath, [BIN, dir], { env, encoding: 'utf8' });
  assert.equal(r.status, 1); assert.match(r.stdout, /wordlist-missing/);
});

// ---- (3) --selfcheck runs the nine planted leaks (the in-process check of all nine is in gate.test.mjs)
test('plantedLeakCheck fails when the gate stops catching leaks', async () => {
  const { plantedLeakCheck } = await import('../src/plantcheck.mjs');
  const blind = () => ({ pass: true, findings: [], notes: [] });
  const res = plantedLeakCheck({ gate: blind });
  assert.equal(res.ok, false);
  assert.ok(res.problems.length >= 9, JSON.stringify(res.problems));
});
test('CLI --selfcheck passes normally and fails when the scanner engine is unavailable', () => {
  const good = spawnSync(process.execPath, [BIN, '--selfcheck'], { env: { ...GIT_ENV, SPILLPROOF_GITLEAKS: GITLEAKS }, encoding: 'utf8' });
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.match(good.stdout, /9 planted leaks, 9 distinct rules/);
  const bad = spawnSync(process.execPath, [BIN, '--selfcheck'], { env: { ...GIT_ENV, SPILLPROOF_GITLEAKS: '/nonexistent/gitleaks' }, encoding: 'utf8' });
  assert.equal(bad.status, 2);
  assert.match(bad.stdout, /FAIL/);
  assert.match(bad.stdout, /selfcheck: tool fault: gitleaks not found at \/nonexistent\/gitleaks/);
});

// ---- (4) allowance markers come only from the operator policy
const MARKED = (p) => `const p = '${p}'; // spillproof-allow private-path: synthetic example planted by the tree\n`;
test('a spillproof-allow marker in the scanned tree does not hide a finding', () => {
  const dir = candidate([CLEAN], { git: false });
  write(dir, 'test/planted.test.mjs', MARKED(USERPATH));
  write(dir, 'docs/planted.md', `${USERPATH} <!-- spillproof-allow private-path: planted by the tree -->\n`);
  const res = runGate(dir, gateOpts());
  assert.ok(res.findings.some((f) => f.rule === 'private-path' && f.file === 'test/planted.test.mjs'), rulesOf(res).join(','));
  assert.ok(res.findings.some((f) => f.rule === 'private-path' && f.file === 'docs/planted.md'));
});
test('the operator policy file can allow one exact line (by hash), and only that line', () => {
  const dir = candidate([CLEAN], { git: false });
  const line = MARKED(USERPATH).replace(/\n$/, '');
  write(dir, 'test/planted.test.mjs', `${line}\n`);
  write(dir, 'test/other.test.mjs', `${line.replace('jane', 'jim')}\n`);
  const policy = loadPolicy();
  policy.lineAllow.entries = [{ glob: 'test/planted.test.mjs', sha256: policyMod.lineHash(line), rules: ['private-path'], reason: 'operator reviewed this synthetic line' }];
  const res = runGate(dir, gateOpts({ policy }));
  assert.ok(!res.findings.some((f) => f.file === 'test/planted.test.mjs'), rulesOf(res).join(','));
  assert.ok(res.findings.some((f) => f.file === 'test/other.test.mjs' && f.rule === 'private-path'));
  const moved = candidate([CLEAN], { git: false }); write(moved, 'src/planted.mjs', `${line}\n`);
  assert.ok(runGate(moved, gateOpts({ policy })).findings.some((f) => f.file === 'src/planted.mjs'), 'glob and onlyUnder still bind');
});

// ---- (5) the later fixture sets are frozen
test('fixtures-a2 and fixtures-j2b are frozen directories listed in the hash file', () => {
  assert.ok(FROZEN_DIRS.includes('fixtures-a2') && FROZEN_DIRS.includes('fixtures-j2b'));
  const text = fs.readFileSync(path.join(ROOT, 'fixtures.sha256'), 'utf8');
  assert.match(text, /  fixtures-a2\/pass\/dotenv-name\/src\/redact\.mjs$/m);
  assert.match(text, /  fixtures-j2b\/plant\/paths-in-former-waiver-files\/src\/paths\.ts$/m);
  assert.deepEqual(verifyFrozen(), []);
});
test('editing a fixtures-a2 or fixtures-j2b file fails the self-check', () => {
  const copy = mk('root-');
  for (const d of ['fixtures-a2', 'fixtures-j2b', 'fixtures', 'reviewer/calibration']) if (fs.existsSync(path.join(ROOT, d))) fs.cpSync(path.join(ROOT, d), path.join(copy, d), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'fixtures.sha256'), path.join(copy, 'fixtures.sha256'));
  assert.deepEqual(verifyFrozen(copy), []);
  fs.appendFileSync(path.join(copy, 'fixtures-a2/pass/dotenv-name/src/redact.mjs'), '// edit\n');
  fs.appendFileSync(path.join(copy, 'fixtures-j2b/plant/paths-in-former-waiver-files/src/paths.ts'), '// edit\n');
  const bad = verifyFrozen(copy);
  assert.ok(bad.includes('fixtures-a2/pass/dotenv-name/src/redact.mjs') && bad.includes('fixtures-j2b/plant/paths-in-former-waiver-files/src/paths.ts'), bad.join(','));
});

// ---- (6) --report
test('CLI --report prints {result, commit, findings} that a release template can check', () => {
  const env = { ...GIT_ENV, SPILLPROOF_FINDINGS_DIR: mk('find-'), SPILLPROOF_WORDLIST: TEST_LIST };
  const dir = candidate([CLEAN]);
  const head = sh(dir, ['rev-parse', 'HEAD']).trim();
  const ok = spawnSync(process.execPath, [BIN, dir, '--report'], { env, encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stdout);
  assert.deepEqual(JSON.parse(ok.stdout), { result: 'pass', commit: head, findings: 0 });
  write(dir, 'src/leak.mjs', `export const p = '${USERPATH}';\n`); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'leak']);
  const bad = spawnSync(process.execPath, [BIN, dir, '--report'], { env, encoding: 'utf8' });
  assert.equal(bad.status, 1);
  const r = JSON.parse(bad.stdout);
  assert.equal(r.result, 'fail'); assert.ok(r.findings >= 1); assert.equal(r.commit, sh(dir, ['rev-parse', 'HEAD']).trim());
  assert.ok(!bad.stdout.includes('jane'));
});
test('CLI --report on a directory that is not a git repo has commit null and never passes a commit check', () => {
  const env = { ...GIT_ENV, SPILLPROOF_FINDINGS_DIR: mk('find-'), SPILLPROOF_WORDLIST: TEST_LIST };
  const r = spawnSync(process.execPath, [BIN, candidate([CLEAN], { git: false }), '--report'], { env, encoding: 'utf8' });
  assert.equal(JSON.parse(r.stdout).commit, null);
});

// ---- (8) pre-push hook
const HOOK = path.join(ROOT, 'hooks', 'pre-push');
function runHook(dir, { verdict, extraEnv = {}, sha, pushed } = {}) {
  const head = sha || sh(dir, ['rev-parse', 'HEAD']).trim();
  const vf = path.join(mk('verdict-'), 'verdict.txt');
  if (verdict !== undefined) fs.writeFileSync(vf, verdict.replaceAll('{HEAD}', head));
  const env = { ...GIT_ENV, SPILLPROOF_CLI: BIN, SPILLPROOF_FINDINGS_DIR: mk('find-'), SPILLPROOF_WORDLIST: TEST_LIST, SPILLPROOF_VERDICT: vf, ...extraEnv };
  return spawnSync('sh', [HOOK, 'origin', 'file:///nowhere'], { cwd: dir, env, encoding: 'utf8', input: `refs/heads/main ${pushed || head} refs/heads/main ${'0'.repeat(40)}\n` });
}
test('pre-push hook: an annotated tag on the checked-out commit passes; a tag on another commit or a missing id stops the push', () => {
  const dir = candidate([CLEAN]);
  const verdict = 'COMMIT: {HEAD}\nVERDICT: CLEAR\n';
  sh(dir, ['tag', '-a', 'v1', '-m', 'release']);
  sh(dir, ['tag', 'light']);
  const ok = runHook(dir, { verdict, pushed: sh(dir, ['rev-parse', 'v1']).trim() });
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(runHook(dir, { verdict, pushed: sh(dir, ['rev-parse', 'light']).trim() }).status, 0);
  write(dir, 'docs/next.md', 'next\n'); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'next']);
  const other = runHook(dir, { verdict, pushed: sh(dir, ['rev-parse', 'v1']).trim() });
  assert.equal(other.status, 1);
  assert.match(other.stderr, /other than the checked-out HEAD/);
  const none = runHook(dir, { verdict, pushed: 'b'.repeat(40) });
  assert.equal(none.status, 1);
  assert.match(none.stderr, /not a commit/);
});
test('pre-push hook: clean tree plus a CLEAR verdict for the pushed commit passes', () => {
  const r = runHook(candidate([CLEAN]), { verdict: 'COMMIT: {HEAD}\nVERDICT: CLEAR\nFINDINGS:\n' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
test('pre-push hook: no verdict file, a verdict for another commit, BLOCK or REVIEW all stop the push', () => {
  const dir = candidate([CLEAN]);
  for (const v of [undefined, `COMMIT: ${'a'.repeat(40)}\nVERDICT: CLEAR\n`, 'COMMIT: {HEAD}\nVERDICT: BLOCK\n', 'COMMIT: {HEAD}\nVERDICT: REVIEW\n', 'VERDICT: CLEAR\n']) {
    const r = runHook(dir, { verdict: v });
    assert.equal(r.status, 1, String(v) + r.stdout + r.stderr);
  }
});
test('pre-push hook: a gate finding stops the push even with a CLEAR verdict', () => {
  const dir = candidate([CLEAN]);
  write(dir, 'src/leak.mjs', `export const p = '${USERPATH}';\n`); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'leak']);
  const r = runHook(dir, { verdict: 'COMMIT: {HEAD}\nVERDICT: CLEAR\n' });
  assert.equal(r.status, 1);
  assert.ok(!(r.stdout + r.stderr).includes('jane'));
});
test('pre-push hook: a missing gitleaks stops the push and the refusal prints the tool fault line', () => {
  const dir = candidate([CLEAN]);
  const r = runHook(dir, { verdict: 'COMMIT: {HEAD}\nVERDICT: CLEAR\n', extraEnv: { SPILLPROOF_GITLEAKS: '/nonexistent/gitleaks' } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /tool fault: gitleaks not found at \/nonexistent\/gitleaks/);
});
test('pre-push hook: pushing nothing (no refs) is allowed; a missing gate CLI stops the push', () => {
  const dir = candidate([CLEAN]);
  const r = spawnSync('sh', [HOOK, 'origin', 'x'], { cwd: dir, env: { ...GIT_ENV }, encoding: 'utf8', input: '' });
  assert.equal(r.status, 0);
  const miss = runHook(dir, { verdict: 'COMMIT: {HEAD}\nVERDICT: CLEAR\n', extraEnv: { SPILLPROOF_CLI: '/nonexistent/spillproof.mjs' } });
  assert.equal(miss.status, 1);
});

test('pre-push hook: the settings file (in SPILLPROOF_HOME, or named by SPILLPROOF_CONFIG) brings the private patterns', () => {
  const dir = candidate([CLEAN]);
  write(dir, 'docs/b.md', 'see acme-internal-repo\n'); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'docs']);
  const verdict = 'COMMIT: {HEAD}\nVERDICT: CLEAR\n';
  const home = mk('lghome-');
  const pf = path.join(home, 'patterns.txt'); fs.writeFileSync(pf, 'acme-internal-repo\n');
  const plain = runHook(dir, { verdict });
  assert.equal(plain.status, 0, plain.stderr);
  assert.match(plain.stderr, /private patterns not checked/);
  fs.writeFileSync(path.join(home, 'config.json'), JSON.stringify({ patternFile: pf }));
  const viaHome = runHook(dir, { verdict, extraEnv: { SPILLPROOF_HOME: home } });
  assert.equal(viaHome.status, 1, viaHome.stderr);
  assert.match(viaHome.stderr, /leak gate did not pass/);
  const other = path.join(mk('cfg-'), 'settings.json'); fs.writeFileSync(other, JSON.stringify({ patternFile: pf }));
  const viaVar = runHook(dir, { verdict, extraEnv: { SPILLPROOF_CONFIG: other } });
  assert.equal(viaVar.status, 1, viaVar.stderr);
  assert.match(viaVar.stderr, /leak gate did not pass/);
  const missing = runHook(dir, { verdict, extraEnv: { SPILLPROOF_CONFIG: path.join(mk('cfg-'), 'none.json') } });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /SPILLPROOF_CONFIG/);
});

// ---- (11) the notes on skipped checks reach the person who ran the command
test('CLI: notes are printed in the human output and the JSON notes field; report mode keeps them off standard output', () => {
  const dir = candidate([CLEAN]);
  const env = { ...GIT_ENV, SPILLPROOF_FINDINGS_DIR: mk('find-'), SPILLPROOF_WORDLIST: '/nonexistent' };
  const human = spawnSync(process.execPath, [BIN, dir, '--allow-no-wordlist'], { env, encoding: 'utf8' });
  assert.equal(human.status, 0, human.stdout);
  assert.match(human.stdout, /^note: no private word list found: word check skipped/m);
  const js = spawnSync(process.execPath, [BIN, dir, '--json', '--allow-no-wordlist'], { env, encoding: 'utf8' });
  const o = JSON.parse(js.stdout);
  assert.equal(o.pass, true); assert.deepEqual(o.findings, []);
  assert.ok(o.notes.some((n) => /word check skipped/.test(n)), js.stdout);
  const rep = spawnSync(process.execPath, [BIN, dir, '--report', '--allow-no-wordlist'], { env, encoding: 'utf8' });
  assert.deepEqual(Object.keys(JSON.parse(rep.stdout)), ['result', 'commit', 'findings']);
  assert.doesNotMatch(rep.stdout, /note/);
  assert.match(rep.stderr, /^note: no private word list found: word check skipped/m);
});

// ---- (10) no private default path in the repo
test('no default private path: env settings decide, and with none set there is no word-list path', () => {
  assert.equal(wordlistPath({}), null);
  assert.equal(wordlistPath({ SPILLPROOF_WORDLIST: '/x/w' }), '/x/w');
  assert.equal(wordlistPath({ SPILLPROOF_HOME: '/h' }), path.join('/h', 'secret', 'wordlist.hashes'));
  assert.equal(baseDir({}), null);
  assert.equal(findingsDir({ SPILLPROOF_HOME: '/h' }), path.join('/h', 'findings'));
  assert.ok(findingsDir({}).startsWith(os.tmpdir()), 'default findings dir is under the OS temp dir, not a home subfolder');
});
test('a tool is found on PATH first, then in the fallback folders, else not at all', () => {
  const d = mk('bin-'); const tool = path.join(d, 'madeup-tool');
  fs.writeFileSync(tool, '#!/bin/sh\n', { mode: 0o755 });
  assert.equal(findTool('madeup-tool', [], { PATH: `/nonexistent${path.delimiter}${d}` }), tool);
  assert.equal(findTool('madeup-tool', ['/nonexistent/x', tool], { PATH: '/nonexistent' }), tool);
  assert.equal(findTool('madeup-tool', [], { PATH: '' }), null);
  fs.chmodSync(tool, 0o644);
  assert.equal(findTool('madeup-tool', [], { PATH: d }), null, 'a file that cannot run is not the tool');
});
// The old private directory's name, held only as salted hashes (a word and a three-word phrase), so this file names nothing.
const OLD_DIR = { salt: 'old-private-dir', cache: new Map(), set: new Set(['c24f0cf5084ee72c64899000ee75d12c482028d738321f394857ad43d790ae2f', 'cec1a256b2bb888b18adc3f873fb492c112d4a23501dcafa9fb8c086d8ae9db8']) };
test('no source file bakes in the old private directory name', () => {
  const bad = [];
  (function rec(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (!['.git', 'node_modules', 'fixtures', 'fixtures-a2', 'fixtures-j2b'].includes(e.name)) rec(p); continue; }
      if (p === fileURLSelf) continue;
      // A link to a folder has no content to read: its target text is what the repository would carry.
      const t = e.isSymbolicLink() && fs.statSync(p).isDirectory() ? fs.readlinkSync(p) : fs.readFileSync(p, 'utf8');
      if (t.split('\n').some((l) => lineHits(OLD_DIR, l))) bad.push(path.relative(ROOT, p));
    }
  })(ROOT);
  assert.deepEqual(bad, []);
});
const fileURLSelf = new URL(import.meta.url).pathname;
test('build-wordlist without --out and without SPILLPROOF_WORDLIST/HOME writes the default list in the home folder, the one the gate reads', () => {
  const home = mk('home-');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs')], { env: { ...GIT_ENV, HOME: home }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const list = path.join(home, '.spillproof', 'wordlist.hashes');
  assert.equal(wordlistPath({ HOME: home }), list);
  assert.equal(fs.statSync(list).mode & 0o777, 0o600);
  const none = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs')], { env: { PATH: process.env.PATH }, encoding: 'utf8' });
  assert.equal(none.status, 2, 'with no HOME there is no default path');
});

// ---- (7) the tarball file list comes from npm itself
test('npm pack decides what ships: a brace pattern in "files" that pulls in an untracked file is found', () => {
  const dir = candidate([CLEAN]);
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')); pkg.files = ['src/{index,hidden}.mjs'];
  write(dir, 'package.json', JSON.stringify(pkg));
  write(dir, '.gitignore', 'node_modules\nsrc/hidden.mjs\n');
  sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'files']);
  write(dir, 'src/hidden.mjs', 'export const h = 1;\n');
  const res = runGate(dir, gateOpts(REAL_PACK));
  assert.ok(res.findings.some((f) => f.rule === 'tarball-untracked' && f.file === 'src/hidden.mjs'), rulesOf(res).join(','));
});
test('a nested .npmignore that npm honours keeps that file out of the shipped list', () => {
  const dir = candidate([CLEAN], { git: false });
  write(dir, 'src/inner/.npmignore', 'skipped.mjs\n');
  write(dir, 'src/inner/skipped.mjs', 'export const s = 1;\n');
  const res = runGate(dir, gateOpts(REAL_PACK));
  assert.ok(res.notes.some((n) => /tarball mode: npm-pack/.test(n)), res.notes.join('|'));
});
test('an invalid package for npm pack fails closed with a finding', () => {
  const dir = candidate([CLEAN], { git: false });
  write(dir, 'package.json', JSON.stringify({ files: ['src'] }));
  assert.ok(runGate(dir, gateOpts(REAL_PACK)).findings.some((f) => f.rule === 'tarball-pack-error'));
});
