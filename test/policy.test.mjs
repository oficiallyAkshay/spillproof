import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runGate } from '../src/gate.mjs';
import { loadPolicy, POLICY_FILE, pathAllowed } from '../src/policy.mjs';
import { checkPath } from '../src/allowlist.mjs';
import { writeWordlist, loadWordlist, lineHits } from '../src/wordlist.mjs';
import { loadCommon, isOrdinary } from '../src/commonwords.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, candidate, gateOpts, CLEAN, GIT_ENV, sampleOf, lineRules } from './helpers.mjs';

const A2 = path.join(ROOT, 'fixtures-a2');
const cand = (kind, name) => candidate([CLEAN, path.join(A2, kind, name)]);
const run = (kind, name, o = {}) => runGate(cand(kind, name), gateOpts(o));
const rules = (res) => [...new Set(res.findings.map((f) => f.rule))];
const without = (key, pred) => { const p = loadPolicy(); p[key] = p[key].filter((x) => !pred(x)); return p; };
const policyJson = JSON.parse(fs.readFileSync(POLICY_FILE, 'utf8'));

// ---- false-positive classes the gate now passes
const PASSES = ['dotenv-name'];
for (const n of PASSES) test(`false-positive class passes: ${n}`, () => assert.deepEqual(run('pass', n).findings, []));

// ---- removing each allowance makes the class fire again, checked at the rule the allowance waives
// (the end-to-end gate case is in package-mode.test.mjs: removing the package allow list)
for (const a of policyJson.pathAllow) {
  test(`removing path allowance ${a.id} brings the finding back`, () => {
    const full = loadPolicy(); const policy = without('pathAllow', (x) => x.id === a.id); const f = sampleOf(a.glob);
    assert.equal(checkPath(f, { policy: full }), null, `${f} passes with the allowance`);
    assert.ok(a.rules.includes(checkPath(f, { policy })), a.id);
    for (const r of a.rules) assert.ok(pathAllowed(full, f, r) && !pathAllowed(policy, f, r), `${a.id} ${r}`);
  });
}
test('removing the hostname ignore brings back hostname', () => {
  const dir = path.join(A2, 'pass', 'dotenv-name');
  assert.deepEqual(lineRules(dir, loadPolicy()), []);
  assert.ok(lineRules(dir, without('hostnameIgnore', () => true)).some((x) => x.startsWith('hostname@')));
});
test('the Claude Code settings file name passes, and removing its hostname ignore brings back hostname', () => {
  const t = mk('host-'); fs.cpSync(CLEAN, t, { recursive: true });
  fs.writeFileSync(path.join(t, 'settings.mjs'), 'export const file = join(repo, ".claude", "settings.local.json");\n');
  assert.deepEqual(runGate(candidate([t]), gateOpts()).findings, []);
  assert.deepEqual(lineRules(t, without('hostnameIgnore', (x) => x === 'settings.local')), ['hostname@settings.mjs:1']);
});
test('a PostHog project key passes gitleaks, and the same value without its phc_ prefix still fires', () => {
  const t = mk('phc-'); fs.cpSync(CLEAN, t, { recursive: true });
  fs.writeFileSync(path.join(t, 'metrics.mjs'), 'export const KEY = "phc_Q7ZXKD4MWPLN3RTBvR8sYc2HfJ6aE9uNbT1kG5mXw0pL";\n');
  assert.deepEqual(runGate(candidate([t]), gateOpts()).findings, []);
  fs.writeFileSync(path.join(t, 'metrics.mjs'), 'export const API_KEY = "Q7ZXKD4MWPLN3RTBvR8sYc2HfJ6aE9uNbT1kG5mXw0pL";\n');
  assert.ok(rules(runGate(candidate([t]), gateOpts())).includes('generic-api-key'));
});
test('policy.json lists every allowance with a reason', () => {
  for (const a of policyJson.pathAllow) assert.ok(a.id && a.glob && a.rules.length && a.reason.length > 8, a.id);
  for (const a of policyJson.hostnameIgnore) assert.ok(a.reason.length > 8);
  assert.deepEqual(policyJson.lineAllow.rules.sort(), ['hostname', 'private-ip', 'private-path']);
  assert.deepEqual(policyJson.lineAllow.onlyUnder.sort(), ['docs/', 'test/', 'tests/']);
});

// ---- planted leaks near the allowances (fixtures/ is frozen and untouched)
test('planted leak 11: a private path in a non-test file is caught; markers without reason or with the wrong rule do not hide it', () => {
  const res = run('plant', '11-private-path-in-code');
  const hit = (f, l) => res.findings.some((x) => x.rule === 'private-path' && x.file === f && x.line === l);
  assert.ok(hit('src/paths.mjs', 2), 'code file');
  assert.ok(hit('test/paths.test.mjs', 2), 'marker without reason');
  assert.ok(hit('test/paths.test.mjs', 3), 'marker for another rule');
});
test('planted leak 12: a word-list hit in code is caught; the marker never covers the word list', () => {
  const res = run('plant', '12-wordlist-hit-in-code');
  const hit = (f, l) => res.findings.some((x) => x.rule === 'private-word' && x.file === f && x.line === l);
  assert.ok(hit('src/app.mjs', 2));
  assert.ok(hit('test/app.test.mjs', 1));
  assert.ok(hit('test/app.test.mjs', 2));
});

// ---- generator: ordinary words and short tokens are dropped before hashing
test('generator drops ordinary and short words, keeps rare tokens, n-grams and tokens with punctuation or digits; prints only a count', () => {
  const home = mk('home-'); const root = mk('repos-'); const out = path.join(mk('sec-'), 'w.hashes'); const extra = path.join(mk('x-'), 'extra.txt');
  fs.writeFileSync(path.join(home, '.gitconfig'), '');
  // 'river' and 'banana' are ordinary; 'abcde' short-ish alpha; the rest must survive
  fs.writeFileSync(extra, ['river', 'banana', 'wxyz', 'zqxplorgnik', 'river bank', 'zqx-widget-9', 'zqxmail@host-zqx.invalid'].join('\n'));
  const dict = path.join(mk('d-'), 'words'); fs.writeFileSync(dict, 'river\nbanana\nbank\n');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--out', out, '--repos-root', root, '--extra-file', extra, '--dict', dict], { env: { ...GIT_ENV, HOME: home }, encoding: 'utf8' });
  assert.equal(r.status, 0); assert.match(r.stdout.trim(), /^wordlist written: count=\d+ files=\d+$/); assert.equal(r.stderr, '');
  const l = loadWordlist(out);
  for (const s of ['zqxplorgnik', 'river bank', 'zqx-widget-9', 'zqxmail@host-zqx.invalid']) assert.ok(lineHits(l, s), `kept: ${s.length}`);
  for (const s of ['a river runs', 'banana split', 'wxyz']) assert.ok(!lineHits(l, s), `dropped: ${s.length}`);
});
test('ordinary-word filter: system dictionary or built-in list; short all-letter tokens dropped; digits and punctuation kept', () => {
  const c = loadCommon('/nonexistent');
  assert.equal(c.source, 'builtin');
  assert.ok(isOrdinary(c, 'river') && isOrdinary(c, 'abcd') && !isOrdinary(c, 'zqxplorgnik') && !isOrdinary(c, 'ab-cd') && !isOrdinary(c, 'abc1') && !isOrdinary(c, 'two words'));
  assert.ok(isOrdinary(c, 'rivers') && isOrdinary(c, 'matrixes') && !isOrdinary(c, 'zqxplorgniks'), 'the plural of an ordinary word is ordinary');
  if (fs.existsSync('/usr/share/dict/words')) assert.equal(loadCommon().source, 'system');
});

// The reference's policy section (docs/reference.md) names every path allowance and hostname ignore in policy.json, and nothing else.
const readmeBullet = (key) => {
  const readme = fs.readFileSync(path.join(ROOT, 'docs', 'reference.md'), 'utf8');
  const section = readme.split('\n## Policy (policy.json)\n')[1].split('\n## ')[0];
  const line = section.split('\n').find((l) => l.startsWith(`- \`${key}\`:`));
  assert.ok(line, `reference policy section has a ${key} bullet`);
  return line;
};
const codeSpans = (line) => line.split(':').slice(1).join(':').match(/`[^`]+`/g).map((s) => s.slice(1, -1));

for (const [key, field] of [['pathAllow', 'glob'], ['hostnameIgnore', 'name']]) {
  test(`reference ${key} bullet lists exactly the entries in policy.json`, () => {
    assert.deepEqual([...new Set(codeSpans(readmeBullet(key)))].sort(), policyJson[key].map((e) => e[field]).sort());
  });
}
