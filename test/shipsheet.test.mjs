// Shipsheet in the gate and in the release: the check runs in the required ci job, the release step makes the release with shipsheet.json,
// npm publish and the line that names the commit to pin stay.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROOT } from '../src/selfcheck.mjs';

const read = (rel) => fs.readFileSync(`${ROOT}/${rel}`, 'utf8');
const code = (text) => text.replace(/^\s*#.*$/gm, '');
const STEP = /uses: outcome-factory\/shipsheet@[0-9a-f]{40}/g;

test('the ci job needs a shipsheet job that checks the change file of a pull request', () => {
  const ci = read('.github/workflows/ci.yml');
  assert.match(ci, /\n  shipsheet:\n/);
  assert.match(ci, /needs: \[[^\]]*\bshipsheet\b[^\]]*\]\n    if: always\(\)/);
  const job = ci.split('\n  shipsheet:\n')[1].split(/\n  [a-z-]+:\n/)[0];
  assert.match(job, /if: github\.event_name == 'pull_request'/m);
  assert.match(job, STEP);
  assert.match(job, /mode: check/);
  assert.match(job, /fetch-depth: 0/);
});

test('the release job asks Shipsheet for the version, publishes on npm, then makes the release and keeps the pin line', () => {
  const rel = code(read('.github/workflows/release.yml'));
  assert.equal(rel.match(STEP).length, 2, 'a trial step and a release step');
  const [trial, real] = [rel.indexOf('trial: true'), rel.indexOf('trial: false')];
  const npm = rel.indexOf('npm publish --provenance --access public');
  assert.ok(trial > 0 && trial < npm && npm < real, 'trial, npm publish, release');
  assert.ok(rel.indexOf('node scripts/ci-passed.mjs') < trial);
  assert.match(rel, /mode: release/);
  assert.match(rel, /shipsheet\.json/);
  assert.match(rel, /Pin it in a workflow to the full commit id %s\.\\n' "\$\{TAG\}" "\$\{GITHUB_SHA\}"/);
  assert.match(rel, /gh release edit/);
  assert.doesNotMatch(rel, /gh release create/);
});

test('the settings and the not-shipped list are there, and a file users run is shipped', () => {
  assert.deepEqual(JSON.parse(read('.shipsheet/settings.json')), { writing: 'default', pictures: 'default' });
  const lines = read('.shipsheet/not-shipped').split('\n').filter((l) => l && !l.startsWith('#'));
  for (const g of ['.github/**', 'docs/**', 'test/**', 'scripts/**']) assert.ok(lines.includes(g), g);
  for (const g of ['bin', 'src', 'hooks', 'rules', 'action']) assert.ok(!lines.some((l) => l.startsWith(`${g}/`)), g);
});
