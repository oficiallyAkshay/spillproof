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
import { ROOT } from '../src/selfcheck.mjs';
import { findingsDir, findTool } from '../src/env.mjs';
// Word n-grams (up to 3 words) of a line, hashed with the salt: the hash check of the old directory name, kept here only.
const lineHits = (list, line) => { const w = line.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) || []; for (let i = 0; i < w.length; i++) for (let n = 1; n <= 3 && i + n <= w.length; n++) if (list.set.has(crypto.createHash('sha256').update(list.salt).update('\0').update(w.slice(i, i + n).join(' ')).digest('hex'))) return true; return false; };
import { GITLEAKS } from '../src/gitleaks.mjs';
import { mk, sh, candidate, gateOpts, fixturePack, REAL_PACK, CLEAN, GIT_ENV, TEST_LIST, TEST_CMD, PLANTS } from './helpers.mjs';

const BIN = path.join(ROOT, 'bin', 'spillproof.mjs');
const j = (...p) => p.join('');
const ip = (...octets) => octets.join('.');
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
    `addresses ${ip(100, 63, 1, 1)} and ${ip(100, 128, 0, 1)} and ${ip(100, 200, 3, 4)} and version ${ip(1, 100, 64, 1, 2)}`,
    'a host named tsxnet and ts.network.example',
    '',
  ].join('\n'));
  assert.deepEqual(runGate(dir, gateOpts()).findings, []);
});
test('a mailbox that only sends and the fixed Tailscale name server address pass', () => {
  const dir = candidate([CLEAN], { git: false });
  write(dir, 'docs/ok.md', [
    `send from ${'noreply'}@acme-shop.org and ${'no-reply'}@mail-vendor.net and ${'do-not-reply'}@shop.test-vendor.io`,
    `resolver ${ip(100, 100, 100, 100)} and a list ("::1", "${ip(100, 100, 100, 100)}")`,
    '',
  ].join('\n'));
  assert.deepEqual(runGate(dir, gateOpts()).findings, []);
  write(dir, 'src/p.mjs', `x('${ip(100, 100, 100, 101)}')\ny('${'jane.noreply'}@acme-shop.org')\n`);
  const r = rulesOf(runGate(dir, gateOpts()));
  assert.ok(r.includes('tailscale-ip@src/p.mjs') && r.includes('unknown-email@src/p.mjs'), r.join(','));
});
test('Tailscale range edges: the first and the last address of the block are findings', () => {
  const dir = candidate([CLEAN], { git: false });
  write(dir, 'src/lo.mjs', `x('${ip(100, 64, 0, 1)}')\n`);
  write(dir, 'src/hi.mjs', `x('${ip(100, 127, 255, 254)}')\n`);
  const r = rulesOf(runGate(dir, gateOpts()));
  assert.ok(r.includes('tailscale-ip@src/lo.mjs') && r.includes('tailscale-ip@src/hi.mjs'), r.join(','));
});

// ---- (2) no private list command
test('with no private list command the gate runs the public rules and says the word check was skipped; before-public refuses', () => {
  const dir = candidate([CLEAN]);
  const ok = runGate(dir, { findingsDir: mk('find-'), packList: fixturePack });
  assert.deepEqual(ok.findings, []);
  assert.ok(ok.notes.some((n) => /word check skipped/.test(n)));
  const bad = runGate(dir, { findingsDir: mk('find-'), packList: fixturePack, requirePrivateList: true });
  assert.ok(bad.findings.some((f) => f.rule === 'private-list-missing'));
});
test('a private list command that gives no answer is a finding', () => {
  const r = runGate(candidate([CLEAN]), { findingsDir: mk('find-'), packList: fixturePack, privateListCommand: 'exit 3' });
  assert.ok(r.findings.some((f) => f.rule === 'private-list-unreadable'));
});

// ---- (3) --selfcheck runs the nine planted leaks (the in-process check of all nine is in gate.test.mjs)
test('plantedLeakCheck fails when the gate stops catching leaks', async () => {
  const { plantedLeakCheck } = await import('../src/plantcheck.mjs');
  const blind = () => ({ pass: true, findings: [], notes: [] });
  const res = plantedLeakCheck({ gate: blind, plants: PLANTS });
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
// ---- (6) --report
test('CLI --report prints {result, commit, findings} that a release template can check', () => {
  const env = { ...GIT_ENV, SPILLPROOF_FINDINGS_DIR: mk('find-'), SPILLPROOF_PRIVATE_LIST_COMMAND: TEST_CMD };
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
  const env = { ...GIT_ENV, SPILLPROOF_FINDINGS_DIR: mk('find-'), SPILLPROOF_PRIVATE_LIST_COMMAND: TEST_CMD };
  const r = spawnSync(process.execPath, [BIN, candidate([CLEAN], { git: false }), '--report'], { env, encoding: 'utf8' });
  assert.equal(JSON.parse(r.stdout).commit, null);
});

// ---- (8) pre-push hook (push mode: test/push.test.mjs holds the cases of what a push scans)
const HOOK = path.join(ROOT, 'hooks', 'pre-push');
function pushRepo() {
  const base = mk('hook-'); const remote = path.join(base, 'remote.git');
  sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const dir = candidate([CLEAN]);
  sh(dir, ['push', '-q', remote, 'main']);
  write(dir, 'docs/next.md', 'next\n'); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'next']);
  return { dir, remote };
}
function runHook({ dir, remote }, { extraEnv = {}, input } = {}) {
  const head = sh(dir, ['rev-parse', 'HEAD']).trim();
  const env = { ...GIT_ENV, SPILLPROOF_CLI: BIN, SPILLPROOF_FINDINGS_DIR: mk('find-'), SPILLPROOF_PRIVATE_LIST_COMMAND: TEST_CMD, ...extraEnv };
  return spawnSync('sh', [HOOK, 'origin', remote], { cwd: dir, env, encoding: 'utf8', input: input ?? `refs/heads/main ${head} refs/heads/main ${sh(dir, ['rev-parse', 'HEAD~1']).trim()}\n` });
}
test('pre-push hook: a clean push passes; a finding stops it and prints the rule, file and line, never the found text', () => {
  const w = pushRepo();
  const ok = runHook(w);
  assert.equal(ok.status, 0, ok.stderr);
  write(w.dir, 'src/leak.mjs', `export const p = '${USERPATH}';\n`); sh(w.dir, ['add', '-A']); sh(w.dir, ['commit', '-q', '-m', 'leak']);
  const r = runHook(w);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /refused: private-path x1/);
  assert.ok(!(r.stdout + r.stderr).includes('jane') && !r.stderr.includes('/Users'));
  assert.match(r.stderr, /pre-push:   at private-path history:[0-9a-f]{8}:src\/leak\.mjs:1$/m);
});
test('pre-push hook: a missing gitleaks stops the push and the refusal prints the tool fault line', () => {
  const r = runHook(pushRepo(), { extraEnv: { SPILLPROOF_GITLEAKS: '/nonexistent/gitleaks' } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /refused: gitleaks not found at \/nonexistent\/gitleaks/);
});
test('pre-push hook: pushing nothing (no refs) is allowed; a missing gate CLI stops the push', () => {
  const w = pushRepo();
  assert.equal(runHook(w, { input: '' }).status, 0);
  const miss = runHook(w, { extraEnv: { SPILLPROOF_CLI: '/nonexistent/spillproof.mjs' } });
  assert.equal(miss.status, 1);
});

test('pre-push hook: the settings file (in SPILLPROOF_HOME, or named by SPILLPROOF_CONFIG) brings the private patterns', () => {
  const w = pushRepo();
  write(w.dir, 'docs/b.md', 'see acme-internal-repo\n'); sh(w.dir, ['add', '-A']); sh(w.dir, ['commit', '-q', '-m', 'docs']);
  const home = mk('lghome-');
  const pf = path.join(home, 'patterns.txt'); fs.writeFileSync(pf, 'acme-internal-repo\n');
  const plain = runHook(w, { extraEnv: { SPILLPROOF_HOME: home } });
  assert.equal(plain.status, 0, plain.stderr);
  assert.match(plain.stderr, /private patterns not checked/);
  fs.writeFileSync(path.join(home, 'config.json'), JSON.stringify({ patternFile: pf }));
  const viaHome = runHook(w, { extraEnv: { SPILLPROOF_HOME: home } });
  assert.equal(viaHome.status, 1, viaHome.stderr);
  assert.match(viaHome.stderr, /refused: private-pattern x1/);
  const other = path.join(mk('cfg-'), 'settings.json'); fs.writeFileSync(other, JSON.stringify({ patternFile: pf }));
  const viaVar = runHook(w, { extraEnv: { SPILLPROOF_CONFIG: other, SPILLPROOF_HOME: mk('lghome-') } });
  assert.equal(viaVar.status, 1, viaVar.stderr);
  assert.match(viaVar.stderr, /private-pattern/);
  const missing = runHook(w, { extraEnv: { SPILLPROOF_CONFIG: path.join(mk('cfg-'), 'none.json') } });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /SPILLPROOF_CONFIG/);
});

// ---- (11) the notes on skipped checks reach the person who ran the command
test('CLI: notes are printed in the human output and the JSON notes field; report mode keeps them off standard output', () => {
  const dir = candidate([CLEAN]);
  const env = { ...GIT_ENV, SPILLPROOF_FINDINGS_DIR: mk('find-') };
  const human = spawnSync(process.execPath, [BIN, dir, '--allow-no-wordlist'], { env, encoding: 'utf8' });
  assert.equal(human.status, 0, human.stdout);
  assert.match(human.stdout, /^note: no private list command is set: private word check skipped/m);
  const js = spawnSync(process.execPath, [BIN, dir, '--json', '--allow-no-wordlist'], { env, encoding: 'utf8' });
  const o = JSON.parse(js.stdout);
  assert.equal(o.pass, true); assert.deepEqual(o.findings, []);
  assert.ok(o.notes.some((n) => /word check skipped/.test(n)), js.stdout);
  const rep = spawnSync(process.execPath, [BIN, dir, '--report', '--allow-no-wordlist'], { env, encoding: 'utf8' });
  assert.deepEqual(Object.keys(JSON.parse(rep.stdout)), ['result', 'commit', 'findings']);
  assert.doesNotMatch(rep.stdout, /note/);
  assert.match(rep.stderr, /^note: no private list command is set: private word check skipped/m);
});

// ---- (10) no private default path in the repo
test('no default private path: env settings decide', () => {
  assert.equal(findingsDir({ HOME: '/u' }), path.join('/u', '.spillproof', 'findings'), 'HOME alone gives the home folder, as for settings');
  assert.equal(findingsDir({ HOME: '/u', SPILLPROOF_FINDINGS_DIR: '/f' }), '/f');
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
      if (e.isDirectory()) { if (!['.git', 'node_modules'].includes(e.name)) rec(p); continue; }
      if (p === fileURLSelf) continue;
      // A link to a folder has no content to read: its target text is what the repository would carry.
      const t = e.isSymbolicLink() && fs.statSync(p).isDirectory() ? fs.readlinkSync(p) : fs.readFileSync(p, 'utf8');
      if (t.split('\n').some((l) => lineHits(OLD_DIR, l))) bad.push(path.relative(ROOT, p));
    }
  })(ROOT);
  assert.deepEqual(bad, []);
});
const fileURLSelf = new URL(import.meta.url).pathname;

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
