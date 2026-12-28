// scripts/npm-mac.mjs is the check of the `npm-mac` job: install the package, build a word list from the stranger's own
// clones and see a made-up leak refused before a push. Here it runs on a tarball packed from this checkout, so no network is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { mk } from './helpers.mjs';
import { newestPublished } from '../scripts/release-due.mjs';

const SCRIPT = path.join(ROOT, 'scripts', 'npm-mac.mjs');
const run = (args, env = {}) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, encoding: 'utf8', timeout: 120000, env: { PATH: process.env.PATH, HOME: mk('npm-mac-home-'), ...env } });

function pack() {
  const scratch = mk('npm-mac-pack-');
  const r = spawnSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', scratch], { cwd: ROOT, encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: scratch, npm_config_cache: path.join(scratch, 'cache'), npm_config_update_notifier: 'false' } });
  assert.equal(r.status, 0, r.stderr);
  return path.join(scratch, JSON.parse(r.stdout)[0].filename);
}

test('npm-mac: the installed package builds a list from the clones, lets a clean push go and refuses a push with a leak', () => {
  const r = run(['--tarball', pack()]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const lines = r.stdout.split('\n').filter((l) => l.startsWith('npm-mac: '));
  assert.deepEqual(lines.map((l) => l.replace(/ \(.*$/, '')), [
    'npm-mac: installed spillproof',
    'npm-mac: private list built from 2 clones',
    'npm-mac: clean push went through',
    'npm-mac: push with a made-up leak refused',
    'npm-mac: PASS',
  ]);
});

test('npm-mac: a package that does not refuse the leak fails the step', () => {
  const r = run(['--tarball', pack(), '--no-hook']);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /npm-mac: FAIL/);
});

test('npm-mac: the ci workflow runs it as one named step on a Mac runner with the package from npm, outside the required gate', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  const job = /^ {2}npm-mac:\n([^]*?)(?=^ {2}\S)/m.exec(ci);
  assert.ok(job, 'ci has an npm-mac job');
  assert.match(job[1], /runs-on: macos-/);
  assert.match(job[1], /- name: npm-mac\n\s+run: node scripts\/npm-mac\.mjs\b(?!.*--tarball)/);
});

const LINUX = path.join(ROOT, 'scripts', 'npm-linux.mjs');
const runLinux = (args) => spawnSync(process.execPath, [LINUX, ...args], { cwd: ROOT, encoding: 'utf8', timeout: 120000, env: { PATH: process.env.PATH, HOME: mk('npm-linux-home-') } });

test('npm-linux: the installed package refuses the made-up leak, lets a clean push go and prints its version', () => {
  const r = runLinux(['--tarball', pack()]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const lines = r.stdout.split('\n').filter((l) => l.startsWith('npm-linux: '));
  assert.match(lines[0], /^npm-linux: installed spillproof \(\d+\.\d+\.\d+\)$/);
  assert.deepEqual(lines.slice(1).map((l) => l.replace(/ \(.*$/, '')), [
    'npm-linux: private list built from 2 clones',
    'npm-linux: clean push went through',
    'npm-linux: push with a made-up leak refused',
    'npm-linux: PASS',
  ]);
});

test('npm-linux: a package that does not refuse the leak fails the step', () => {
  const r = runLinux(['--tarball', pack(), '--no-hook']);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /npm-linux: FAIL/);
});

test('npm-linux: the ci workflow runs it as one named step on a Linux runner with the package from npm, outside the required gate', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  const job = /^ {2}npm-linux:\n([^]*?)(?=^ {2}\S)/m.exec(ci);
  assert.ok(job, 'ci has an npm-linux job');
  assert.match(job[1], /runs-on: ubuntu-/);
  assert.match(job[1], /- name: npm-linux\n\s+run: node scripts\/npm-linux\.mjs\b(?!.*--tarball)/);
  assert.doesNotMatch(ci.slice(ci.indexOf('  ci:\n')), /npm-linux/);
});

test('npm-mac: the version tested is the newest plain version npm holds, never one the release has not published', () => {
  assert.equal(newestPublished(['0.0.0-stage', '0.0.1', '0.3.3', '0.3.10', '0.3.4-rc.1']), '0.3.10');
  assert.equal(newestPublished(['0.0.0-stage']), null);
  assert.equal(newestPublished([]), null);
  const src = fs.readFileSync(SCRIPT, 'utf8');
  assert.doesNotMatch(src, /decideHere/);
});
