// The plain private list: a command gives it, gitleaks matches it in memory. A private word in a file, a commit message,
// a branch name and a pull request text is refused. Every word and leak here is put together while the test runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { runPush, pushReport } from '../src/push.mjs';
import { readPrivateList, privateToml } from '../src/privaterules.mjs';
import { textFindings } from '../src/gitleaks.mjs';
import { mk, sh, GIT_ENV, OK_ID } from './helpers.mjs';

const WORD = ['quillmoor', 'harbour'].join('');            // the made-up private word
const PATTERN = ['zephyr', '-[a-z]{3}', '-lab'].join('');  // a made-up private pattern
const listFile = (lines) => { const f = path.join(mk('plain-'), 'list'); fs.writeFileSync(f, `${lines.join('\n')}\n`); return f; };
const CMD = (lines) => `cat ${listFile(lines)}`;
const SCREEN = path.join(ROOT, 'bin', 'screen.mjs');

function repo({ file = 'export const a = 1;\n', message = 'add a file' } = {}) {
  const dir = mk('plain-repo-');
  sh(dir, ['init', '-q', '-b', 'main']);
  fs.writeFileSync(path.join(dir, 'a.mjs'), file);
  sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', message]);
  return dir;
}
const push = (dir, command, ref = 'refs/heads/main') => {
  const sha = sh(dir, ['rev-parse', 'HEAD']).trim();
  return runPush({ dir, lines: `${ref} ${sha} ${ref} ${'0'.repeat(40)}\n`, opts: { findingsDir: mk('find-'), allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email], privateListCommand: command }, env: { ...GIT_ENV, PATH: process.env.PATH } });
};
const rules = (res) => res.findings.map((f) => f.rule);

test('a clean push passes with the list from a command', () => {
  const res = push(repo(), CMD([WORD, PATTERN]));
  assert.deepEqual(res.faults, []); assert.deepEqual(res.findings, []);
});

test('a private word in a file is refused, in any case, and the report never prints it', () => {
  const res = push(repo({ file: `// ${WORD.toUpperCase()} was here\n` }), CMD([WORD]));
  assert.ok(rules(res).includes('private-word'));
  const said = pushReport(res).join('\n') + JSON.stringify(res.findings);
  assert.ok(!said.toLowerCase().includes(WORD));
});

test('a private pattern matches in a file', () => {
  const res = push(repo({ file: `// ${PATTERN.replace('[a-z]{3}', 'abc')}\n` }), CMD([PATTERN]));
  assert.ok(rules(res).includes('private-word'));
});

test('a private word in a commit message is refused (gitleaks alone does not read messages)', () => {
  const res = push(repo({ message: `move the ${WORD} code` }), CMD([WORD]));
  assert.ok(res.findings.some((f) => f.rule === 'private-word' && f.file.startsWith('commit:')));
});

test('a private word in a branch name is refused', () => {
  const res = push(repo(), CMD([WORD]), `refs/heads/fix-${WORD}`);
  assert.ok(res.findings.some((f) => f.rule === 'private-word' && f.file.startsWith('branch:')));
});

test('a pull request title and description are screened by one command', () => {
  const run = (text, command = CMD([WORD])) => spawnSync('node', [SCREEN, 'screen', 'pr-text'], { input: text, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: os.tmpdir(), SPILLPROOF_PRIVATE_LIST_COMMAND: command } });
  const bad = run(`Title\n\nthis moves the ${WORD} folder\n`);
  assert.equal(bad.status, 1); assert.match(bad.stderr, /private-word pr-text:3/); assert.ok(!bad.stderr.toLowerCase().includes(WORD));
  assert.equal(run('Title\n\nnothing private\n').status, 0);
  assert.equal(run('x', 'exit 3').status, 2, 'no answer from the command stops it');
});

test('no answer from the command stops a push', () => {
  for (const command of ['exit 3', 'true']) {
    const res = push(repo(), command);
    assert.equal(res.pass, false); assert.equal(res.faults.length, 1);
  }
});

test('the list stays in memory: it is not on disk and not in the argument list of gitleaks', () => {
  const seen = readPrivateList(CMD([WORD]));
  const toml = privateToml({ lines: seen.lines }).toml;
  const r = textFindings([['t', `a ${WORD}`]], process.env, toml);
  assert.equal(r.findings[0].rule, 'private-word');
  assert.ok(!fs.readdirSync(os.tmpdir()).some((n) => { try { return fs.statSync(path.join(os.tmpdir(), n)).isFile() && fs.readFileSync(path.join(os.tmpdir(), n), 'utf8').includes(WORD); } catch { return false; } }));
});

test('an entry that is not a pattern is a fault that does not print it', () => {
  const bad = ['(' + WORD];
  const r = privateToml({ command: CMD(bad) });
  assert.ok(r.fault && !r.fault.includes(WORD));
});

// A pattern that JavaScript accepts and the Go engine of gitleaks refuses (a look-ahead) names its entry in one line and is not the install message.
test('an entry that Go regex rejects is a one-line fault that names it and does not print it', () => {
  const lines = [WORD, `${WORD}x(?=y)`];
  const r = privateToml({ lines });
  assert.ok(r.fault, 'a fault');
  assert.ok(!r.fault.includes('\n') && !r.fault.includes(WORD) && /entry 2\b/.test(r.fault) && !/install/i.test(r.fault), r.fault);
  const out = spawnSync('node', [SCREEN, 'screen', 'pr-text'], { input: 'x', encoding: 'utf8', env: { PATH: process.env.PATH, HOME: os.tmpdir(), SPILLPROOF_PRIVATE_LIST_COMMAND: CMD(lines) } });
  assert.equal(out.status, 2); assert.match(out.stderr, /entry 2\b/); assert.ok(!/install/i.test(out.stderr));
});
