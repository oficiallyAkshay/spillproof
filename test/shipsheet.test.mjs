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

test('the release job asks Shipsheet for the version, makes the release, then publishes on npm, and keeps the pin line', () => {
  const rel = code(read('.github/workflows/release.yml'));
  assert.equal(rel.match(STEP).length, 2, 'a trial step and a release step');
  const [trial, real] = [rel.indexOf('trial: true'), rel.indexOf('trial: false')];
  const npm = rel.indexOf('npm publish --provenance --access public');
  assert.ok(trial > 0 && trial < real && real < npm, 'trial, release, npm publish');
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

const stepsOf = (yml) => {
  const out = [];
  for (const line of yml.split('\n')) {
    if (/^ {6}- /.test(line)) out.push(line + '\n');
    else if (out.length && !/^\s*#/.test(line)) out[out.length - 1] += line + '\n';
  }
  return out;
};

test('npm, the release and the pin line run only when the trial output release is true, and npm publish is never first', () => {
  const list = stepsOf(read('.github/workflows/release.yml'));
  const trial = list.findIndex((s) => /id: plan/.test(s) && /trial: true/.test(s));
  assert.ok(trial >= 0, 'the trial step has id plan');
  for (const name of ['publish on npm', 'publish the release with Shipsheet', 'name the commit to pin']) {
    const i = list.findIndex((s) => s.includes(`name: ${name}`));
    assert.ok(i > trial, `${name} comes after the trial`);
    assert.match(list[i], /if: .*steps\.plan\.outputs\.release == 'true'/, name);
  }
  const publishing = list.map((s, i) => [s, i]).filter(([s]) => /npm publish/.test(s.replace(/^\s*#.*$/gm, '')));
  assert.equal(publishing.length, 1);
  assert.ok(publishing[0][1] > trial, 'no npm publish before the trial');
  assert.match(publishing[0][0], /steps\.plan\.outputs\.release == 'true'/);
});

test('both Shipsheet steps use the commit that gives the release output', () => {
  const rel = read('.github/workflows/release.yml');
  const shas = [...rel.matchAll(/outcome-factory\/shipsheet@([0-9a-f]{40})/g)].map((m) => m[1]);
  assert.deepEqual(shas, Array(2).fill('dd13e27c26ca585549813492d006819b1669ace2'));
});

test('a version already on npm stops the run with an error and is not skipped', () => {
  const list = stepsOf(read('.github/workflows/release.yml'));
  const pub = list.find((s) => s.includes('name: publish on npm'));
  const then = pub.split('npm view')[1].split('npm publish')[0];
  assert.match(then, /::error::/);
  assert.match(then, /exit 1/);
  assert.doesNotMatch(pub, /\belse\b/);
});

test('npm is never ahead of the tags: the release is made before npm publish, so a failed publish leaves nothing half done', () => {
  const list = stepsOf(read('.github/workflows/release.yml'));
  const at = (name) => list.findIndex((s) => s.includes(`name: ${name}`));
  const pub = at('publish on npm');
  assert.ok(at('publish the release with Shipsheet') < pub, 'the release comes before npm publish');
  assert.ok(at('planned version is not on npm yet') < at('publish the release with Shipsheet'), 'the guard stays before any publish');
  assert.ok(list[at('planned version is not on npm yet')].includes('scripts/release-due.mjs --check-npm'), 'the one guard');
});
