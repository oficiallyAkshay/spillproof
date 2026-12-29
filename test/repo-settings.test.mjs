import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runGate } from '../src/gate.mjs';
import { repoSettingsFault, REPO_SETTINGS_FILE } from '../src/reposettings.mjs';
import { candidate, gateOpts, mk, sh, CLEAN, OK_ID } from './helpers.mjs';

const put = (dir, rel, data) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), data); };
const settings = (o) => JSON.stringify(o);
const ALLOW = { pathAllow: [{ glob: 'services/**', rules: ['disallowed-dir', 'disallowed-file'], reason: 'service folder of this repository' }] };
const KEY = `export const K = '${'AKIA' + 'Q7ZXKD4MWPLN3RTB'}';\nexport const S = '${'wJ9kQz3VbN7mXr2LpT5y' + 'Hc8DfG1sAe6UoI4uYxKt'}';\n`;
const tree = (files, cfg) => {
  const t = mk('rs-');
  for (const [f, d] of Object.entries(files)) put(t, f, d);
  if (cfg) put(t, REPO_SETTINGS_FILE, settings(cfg));
  return candidate([CLEAN, t]);
};
const rules = (r) => r.findings.map((f) => f.rule).sort();
const FILES = { 'services/api/schema.prisma': 'model A {}\n', 'services/.tool/run.mjs': 'export const x = 1;\n' };

test('without a settings file an unknown folder and file type are findings', () => {
  assert.deepEqual([...new Set(rules(runGate(tree(FILES), gateOpts())))], ['disallowed-dir', 'disallowed-file']);
});
test('a path allowance in the repository settings file clears them', () => {
  const r = runGate(tree(FILES, ALLOW), gateOpts());
  assert.deepEqual(r.findings, []);
  assert.ok(r.notes.some((n) => n.startsWith('repository settings: 1 path allowances')));
});
test('an unknown file type outside the allowed globs still fails', () => {
  const r = runGate(tree({ ...FILES, 'other/data.xyz': 'x\n' }, ALLOW), gateOpts());
  assert.deepEqual(r.findings.map((f) => `${f.rule} ${f.file}`), ['disallowed-file other/data.xyz']);
});
test('a planted key and a planted private path inside an allowed folder still fail', () => {
  const r = runGate(tree({ ...FILES, 'services/api/k.mjs': KEY, 'services/api/p.mjs': `const p = '/${'Users'}/${'jdoe'}/work';\n` }, ALLOW), gateOpts());
  const rs = new Set(rules(r));
  assert.ok(rs.has('private-path'));
  assert.ok([...rs].some((x) => /aws|generic|key|secret/i.test(x)), `rules: ${[...rs]}`);
});
test('a secret-file name inside an allowed folder still fails', () => {
  const r = runGate(tree({ ...FILES, 'services/.env': 'A=1\n' }, ALLOW), gateOpts());
  assert.ok(rules(r).includes('secret-file'));
});
test('a settings file that is not committed grants nothing', () => {
  const dir = tree(FILES);
  put(dir, REPO_SETTINGS_FILE, settings(ALLOW));
  const rs = rules(runGate(dir, gateOpts()));
  assert.ok(rs.includes('disallowed-dir'));
});
test('a bad settings file is a finding and grants nothing', () => {
  for (const cfg of [{ pathAllow: [{ glob: '**', rules: ['disallowed-dir'], reason: 'everything at all' }] }, { pathAllow: [{ glob: 'services/**', rules: ['private-path'], reason: 'content rule' }] }, { wordlist: [] }]) {
    const r = runGate(tree(FILES, cfg), gateOpts());
    assert.ok(rules(r).includes('repo-settings-invalid'));
    assert.ok(rules(r).includes('disallowed-dir'));
  }
  const dir = tree(FILES); put(dir, REPO_SETTINGS_FILE, '{ not json'); sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', '-m', 'bad settings']);
  assert.ok(rules(runGate(dir, gateOpts())).includes('repo-settings-invalid'));
});
test('settings fault text names the problem and never the input', () => {
  assert.equal(repoSettingsFault({ commitAllow: [{ sha: 'abc', reason: 'a named public commit' }] }), 'a commitAllow entry needs the full 40-character commit id in lower case');
  assert.equal(repoSettingsFault({ pathAllow: [] , commitAllow: [] }), null);
});
test('a named commit may keep its author identity; another commit may not', () => {
  const dir = tree(FILES, ALLOW);
  const other = { name: 'Real Person', email: ['real.person', 'mail.invalidprovider.org'].join('@') };
  put(dir, 'a.md', '# a\n'); sh(dir, ['add', '-A', '-f'], other); sh(dir, ['commit', '-q', '-m', 'one'], other);
  const sha1 = sh(dir, ['rev-parse', 'HEAD']).trim();
  put(dir, REPO_SETTINGS_FILE, settings({ ...ALLOW, commitAllow: [{ sha: sha1, reason: 'public commit by the package bot' }] }));
  sh(dir, ['add', '-A', '-f'], OK_ID); sh(dir, ['commit', '-q', '-m', 'baseline'], OK_ID);
  assert.deepEqual(runGate(dir, gateOpts()).findings, []);
  put(dir, 'b.md', '# b\n'); sh(dir, ['add', '-A', '-f'], other); sh(dir, ['commit', '-q', '-m', 'two'], other);
  const r = runGate(dir, gateOpts());
  assert.deepEqual(r.findings.map((f) => f.rule), ['identity']);
});
test('a commit allowance does not waive a secret in that commit', () => {
  const dir = tree(FILES, ALLOW);
  put(dir, 'k.mjs', KEY); sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', '-m', 'key']);
  const sha = sh(dir, ['rev-parse', 'HEAD']).trim();
  fs.rmSync(path.join(dir, 'k.mjs'));
  put(dir, REPO_SETTINGS_FILE, settings({ ...ALLOW, commitAllow: [{ sha, reason: 'a public commit with a key' }] }));
  sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', '-m', 'drop key']);
  assert.ok(runGate(dir, gateOpts()).findings.length > 0);
});

// ---- shape faults: one line and exit 2, never a stack trace or a finding
import { spawnSync } from 'node:child_process';
import { loadPolicy } from '../src/policy.mjs';
import { settingsFault } from '../src/settings.mjs';
const BIN = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'bin', 'spillproof.mjs');
const cli = (args) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8' });
const oneLine = (r) => r.stderr.trim().split('\n').filter(Boolean);
test('pathAllow as an object stops the scan with one line and exit 2', () => {
  const dir = mk('rs-'); put(dir, 'a.txt', 'x\n'); put(dir, REPO_SETTINGS_FILE, '{"pathAllow":{}}');
  const r = cli([dir, '--allow-no-wordlist']);
  assert.equal(r.status, 2);
  assert.equal(oneLine(r).length, 1, r.stderr);
  assert.match(r.stderr, /pathAllow must be a list/);
});
test('a malformed policy file stops with one line, never an empty policy', () => {
  const dir = mk('pol-');
  for (const [name, text, re] of [['bad.json', '{ nope', /not valid JSON/], ['list.json', '[]', /one JSON object/], ['shape.json', '{"pathAllow":{}}', /pathAllow must be a list/], ['entry.json', '{"pathAllow":[5]}', /needs a glob/]]) {
    const f = path.join(dir, name); fs.writeFileSync(f, text);
    assert.throws(() => loadPolicy(f), (e) => e.configFault && re.test(e.message), name);
  }
  assert.throws(() => loadPolicy(path.join(dir, 'missing.json')), /no such file/);
});
test('a settings file with patternFile:5 or packageMode:"no" is a fault', () => {
  assert.match(settingsFault({ patternFile: 5 }, 'settings'), /patternFile must be a file path/);
  assert.match(settingsFault({ packageMode: 'no' }, 'settings'), /packageMode must be true or false/);
  const dir = mk('rs-'); const cfg = path.join(dir, 'c.json'); fs.writeFileSync(cfg, '{"patternFile":5}');
  const r = cli([dir, '--config', cfg, '--allow-no-wordlist']);
  assert.equal(r.status, 2); assert.match(oneLine(r)[0], /patternFile must be a file path/);
});
