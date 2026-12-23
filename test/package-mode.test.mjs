import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runGate } from '../src/gate.mjs';
import { loadPolicy, POLICY_FILE, pathAllowed, withPackageAllow } from '../src/policy.mjs';
import { checkPath } from '../src/allowlist.mjs';
import { candidate, gateOpts, mk, CLEAN, sampleOf } from './helpers.mjs';

const policyJson = JSON.parse(fs.readFileSync(POLICY_FILE, 'utf8'));
const put = (dir, rel, data) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), data); };
const FONT = Buffer.from([0x77, 0x4f, 0x46, 0x32, 0, 0, 0, 1, 0, 2, 0, 3]);

// What a package legitimately ships: changeset folder, .gitignore, font files, the vendored tools folder.
function packageTree(extra = () => {}) {
  const t = mk('pkg-');
  put(t, '.gitignore', 'node_modules\n');
  put(t, '.changeset/config.json', '{ "changelog": "@changesets/cli/changelog" }\n');
  put(t, '.changeset/README.md', '# Changesets\n');
  put(t, '.changeset/brave-lions-sing.md', '---\n"demo": patch\n---\n\nFix a typo.\n');
  put(t, 'assets/fonts/inter.woff2', FONT);
  put(t, 'assets/fonts/inter.ttf', FONT);
  put(t, 'assets/fonts/inter.woff', FONT);
  put(t, 'assets/fonts/inter.otf', FONT);
  put(t, '.vendored-tool/bin/tool.mjs', 'export const x = 1;\n');
  put(t, '.vendored-tool/lib/util.mjs', 'export const y = 2;\n');
  extra(t);
  return candidate([CLEAN, t]);
}
// The vendored tools folder is named in the settings file (packageAllowDirs), never built into the policy.
const VENDOR = { packageAllowDirs: ['.vendored-tool'] };
const run = (dir, o = {}) => runGate(dir, gateOpts(o.packageMode ? { ...VENDOR, ...o } : o));
const rules = (res) => [...new Set(res.findings.map((f) => f.rule))];
const KEY = `export const K = '${'AKIA' + 'Q7ZXKD4MWPLN3RTB'}';\nexport const S = '${'wJ9kQz3VbN7mXr2LpT5y' + 'Hc8DfG1sAe6UoI4uYxKt'}';\n`;

test('default mode still flags the package files (unchanged)', () => {
  const r = rules(run(packageTree()));
  assert.ok(r.includes('disallowed-dir'));
  assert.ok(r.includes('disallowed-file'));
  assert.ok(r.includes('binary-file'));
});
test('package mode: changeset folder, .gitignore, font files and the vendored tools folder return no finding', () => {
  assert.deepEqual(run(packageTree(), { packageMode: true }).findings, []);
});
test('package mode: a secret-file name next to a font is still a finding', () => {
  const res = run(packageTree((t) => { put(t, 'assets/fonts/inter.woff2.env', 'X=1\n'); put(t, 'assets/fonts/inter.pem', 'x\n'); }), { packageMode: true });
  assert.deepEqual(res.findings.filter((f) => f.rule === 'secret-file').map((f) => f.file).sort(), ['assets/fonts/inter.pem', 'assets/fonts/inter.woff2.env']);
});
test('package mode: a made-up secret in the text of a file in the fonts folder is still a finding', () => {
  const res = run(packageTree((t) => put(t, 'assets/fonts/OFL.txt', KEY)), { packageMode: true });
  assert.ok(res.findings.some((f) => f.file === 'assets/fonts/OFL.txt'));
});
test('package mode: a made-up secret inside the changeset folder and the vendored folder is still a finding', () => {
  const res = run(packageTree((t) => { put(t, '.changeset/note.md', KEY); put(t, '.vendored-tool/lib/k.mjs', KEY); }), { packageMode: true });
  for (const f of ['.changeset/note.md', '.vendored-tool/lib/k.mjs']) assert.ok(res.findings.some((x) => x.file === f), f);
});
test('package mode: other dot folders and other binaries are still findings', () => {
  const res = run(packageTree((t) => { put(t, '.private-notes/a.md', 'x\n'); put(t, 'assets/blob.bin', FONT); }), { packageMode: true });
  assert.ok(res.findings.some((f) => f.rule === 'disallowed-dir' && f.file === '.private-notes/a.md'));
  assert.ok(res.findings.some((f) => f.file === 'assets/blob.bin'));
});
test('package mode: a vendored tools folder not named in packageAllowDirs is a finding', () => {
  const res = run(packageTree(), { packageMode: true, packageAllowDirs: [] });
  assert.deepEqual([...new Set(res.findings.map((f) => f.file.split('/')[0]))], ['.vendored-tool']);
});
// The one end-to-end allowance-removal case: a full gate run. Each allowance is then checked at the rule level.
test('removing the package allow list brings the findings back in package mode', () => {
  const policy = loadPolicy(); policy.packageAllow = [];
  assert.ok(rules(run(packageTree(), { packageMode: true, policy })).includes('disallowed-dir'));
});
for (const a of policyJson.packageAllow) {
  test(`removing package allowance ${a.id} brings findings back in package mode`, () => {
    const full = withPackageAllow(loadPolicy()); const policy = loadPolicy(); policy.packageAllow = policy.packageAllow.filter((x) => x.id !== a.id);
    const without = withPackageAllow(policy); const f = sampleOf(a.glob);
    assert.equal(checkPath(f, { policy: full }), null, `${f} passes with the allowance`);
    assert.ok(a.rules.includes(checkPath(f, { policy: without })), a.id);
    for (const r of a.rules) assert.ok(pathAllowed(full, f, r) && !pathAllowed(without, f, r), `${a.id} ${r}`);
  });
}
test('packageAllow entries carry an id and reason, and waive only path rules', () => {
  assert.ok(policyJson.packageAllow.length > 0);
  for (const a of policyJson.packageAllow) {
    assert.ok(a.id && a.glob && a.reason.length > 8, a.id);
    for (const r of a.rules) assert.ok(['disallowed-dir', 'disallowed-file', 'binary-file'].includes(r), a.id);
  }
});
