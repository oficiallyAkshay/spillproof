import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runGate } from '../src/gate.mjs';
import { loadPolicy, POLICY_FILE, pathAllowed } from '../src/policy.mjs';
import { checkPath } from '../src/allowlist.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, candidate, gateOpts, CLEAN, GIT_ENV, sampleOf, lineRules, A2 } from './helpers.mjs';

const cand = (kind, name) => candidate([CLEAN, path.join(A2, kind, name)]);
const run = (kind, name, o = {}) => runGate(cand(kind, name), gateOpts(o));
const rules = (res) => [...new Set(res.findings.map((f) => f.rule))];
const without = (key, pred) => { const p = loadPolicy(); p[key] = p[key].filter((x) => !pred(x)); return p; };
const PHC = ['Q7ZXKD4MWPLN3RTB', 'vR8sYc2HfJ6aE9uNbT1kG5mXw0pL'].join('');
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
test('a PostHog project key passes gitleaks, and the same value without its phc_ prefix still fires', () => {
  const t = mk('phc-'); fs.cpSync(CLEAN, t, { recursive: true });
  fs.writeFileSync(path.join(t, 'metrics.mjs'), `export const KEY = "${['phc', PHC].join('_')}";\n`);
  assert.deepEqual(runGate(candidate([t]), gateOpts()).findings, []);
  fs.writeFileSync(path.join(t, 'metrics.mjs'), `export const API_KEY = "${PHC}";\n`);
  assert.ok(rules(runGate(candidate([t]), gateOpts())).includes('generic-api-key'));
});
test('policy.json lists every allowance with a reason', () => {
  for (const a of policyJson.pathAllow) assert.ok(a.id && a.glob && a.rules.length && a.reason.length > 8, a.id);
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

// The reference's policy section (docs/reference.md) names every path allowance and hostname ignore in policy.json, and nothing else.
const readmeBullet = (key) => {
  const readme = fs.readFileSync(path.join(ROOT, 'docs', 'reference.md'), 'utf8');
  const section = readme.split('\n## Policy (policy.json)\n')[1].split('\n## ')[0];
  const line = section.split('\n').find((l) => l.startsWith(`- \`${key}\`:`));
  assert.ok(line, `reference policy section has a ${key} bullet`);
  return line;
};
const codeSpans = (line) => line.split(':').slice(1).join(':').match(/`[^`]+`/g).map((s) => s.slice(1, -1));

for (const [key, field] of [['pathAllow', 'glob']]) {
  test(`reference ${key} bullet lists exactly the entries in policy.json`, () => {
    assert.deepEqual([...new Set(codeSpans(readmeBullet(key)))].sort(), policyJson[key].map((e) => e[field]).sort());
  });
}
