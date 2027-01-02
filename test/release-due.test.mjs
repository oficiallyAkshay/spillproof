// The release decision: a change users run is due, words, tests and CI are not, and the next version comes from the newest tag.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { versionOf } from '../src/metrics.mjs';
import { mk, sh } from './helpers.mjs';
import { decide, decideHere, newestTag, nextTag, isRunFile, newestPublished, npmAhead } from '../scripts/release-due.mjs';

const put = (dir, file, text) => { fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true }); fs.writeFileSync(path.join(dir, file), text); };
const commit = (dir, file, text) => { put(dir, file, text); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', `change ${file}`]); };
function repo() {
  const dir = mk('rd-');
  sh(dir, ['init', '-q', '-b', 'main']);
  commit(dir, 'src/a.mjs', 'one');
  sh(dir, ['tag', 'v0.3.1']);
  return dir;
}
const here = (dir, ref = 'HEAD') => { const cwd = process.cwd(); process.chdir(dir); try { return decideHere(ref); } finally { process.chdir(cwd); } };

test('a change to a file users run is due', () => {
  const dir = repo();
  commit(dir, 'src/a.mjs', 'two');
  const r = here(dir);
  assert.deepEqual([r.due, r.tag, r.next], [true, 'v0.3.1', 'v0.3.2']);
  assert.ok(['bin/x', 'src/y/z.mjs', 'hooks/pre-push', 'rules/public.toml', 'policy.json', 'package.json', 'action.yml', 'action/run.sh'].every(isRunFile));
});

test('a change of only words, tests or CI is not due', () => {
  const dir = repo();
  commit(dir, 'README.md', 'words');
  commit(dir, 'docs/guide.md', 'words');
  commit(dir, 'test/a.test.mjs', 'x');
  commit(dir, '.github/workflows/ci.yml', 'x');
  assert.equal(here(dir).due, false);
  assert.ok(!['README.md', 'test/a.test.mjs', '.github/workflows/ci.yml', 'scripts/shard.mjs', 'CHANGELOG.md'].some(isRunFile));
});

test('two merges close together make one release; the next run after it is not due', () => {
  const dir = repo();
  commit(dir, 'src/a.mjs', 'two');
  commit(dir, 'bin/b.mjs', 'three');
  const r = here(dir);
  assert.equal(r.due, true);
  sh(dir, ['tag', r.next]);
  const again = here(dir);
  assert.deepEqual([again.due, again.tag, again.next], [false, 'v0.3.2', 'v0.3.3']);
});

test('a run for an older commit does nothing when a later commit is already released', () => {
  const dir = repo();
  commit(dir, 'src/a.mjs', 'two');
  const old = sh(dir, ['rev-parse', 'HEAD']).trim();
  commit(dir, 'src/a.mjs', 'three');
  sh(dir, ['tag', 'v0.3.2']);
  assert.equal(here(dir, old).due, false);
});

test('a release missed earlier is covered by the next run, comparing with the newest tag', () => {
  const dir = repo();
  commit(dir, 'src/a.mjs', 'two'); // merged, no release made
  commit(dir, 'README.md', 'words only'); // the next merge changes only words
  assert.equal(here(dir).due, true);
});

test('the newest tag is by version number, not by name order, and the next one raises the patch', () => {
  assert.equal(newestTag(['v0.9.0', 'v0.10.0', 'v0.2.5', 'latest']), 'v0.10.0');
  assert.equal(nextTag('v0.10.0'), 'v0.10.1');
  assert.equal(nextTag(null), 'v0.0.1');
  assert.equal(decide({ tags: [], changed: ['src/a.mjs'], tagIsAncestor: true }).due, true);
});

test('the command prints the decision for the workflows', () => {
  const dir = repo();
  commit(dir, 'src/a.mjs', 'two');
  const r = spawnSync('node', [path.join(ROOT, 'scripts/release-due.mjs')], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.stdout, 'tag=v0.3.1\nnext=v0.3.2\ndue=true\n');
});

test('the workflows use the decision: a release due job on pull requests, a release at once on main, no schedule', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  const rel = fs.readFileSync(path.join(ROOT, '.github/workflows/release.yml'), 'utf8');
  assert.match(ci, /name: release due\n/);
  assert.match(ci, /node scripts\/release-due\.mjs/);
  assert.doesNotMatch(ci.match(/needs: \[(test[^\]]*)\]/)[1], /release/);
  assert.match(rel, /node scripts\/release-due\.mjs/);
  assert.match(rel, /workflow_dispatch/);
  assert.doesNotMatch(rel, /^\s*(schedule|- cron):/m);
  assert.doesNotMatch(rel.replace(/^\s*#.*$/gm, ''), /package\.json/);
});

test('a release with a feature raises the middle number and sets the last to 0; fixes alone raise the last by 1', () => {
  assert.equal(nextTag('v0.3.7', true), 'v0.4.0');
  assert.equal(nextTag('v0.3.7', false), 'v0.3.8');
  assert.equal(nextTag('v0.9.2', true), 'v0.10.0');
  assert.equal(decide({ tags: ['v0.3.7'], changed: ['src/a.mjs'], tagIsAncestor: true, added: ['.github/notes/x.svg'] }).next, 'v0.4.0');
  assert.equal(decide({ tags: ['v0.3.7'], changed: ['src/a.mjs'], tagIsAncestor: true, messages: ['Add it\n\nKind: feature\n'] }).next, 'v0.4.0');
  assert.equal(decide({ tags: ['v0.3.7'], changed: ['src/a.mjs'], tagIsAncestor: true, messages: ['Fix it\n\nKind: fix\n'] }).next, 'v0.3.8');
});

test('in a repository: a merge with a change note is a feature, one without is a fix', () => {
  const dir = repo();
  commit(dir, 'src/a.mjs', 'two');
  assert.equal(here(dir).next, 'v0.3.2');
  commit(dir, '.github/notes/new.svg', '<svg/>');
  assert.deepEqual([here(dir).due, here(dir).next], [true, 'v0.4.0']);
  sh(dir, ['tag', 'v0.4.0']);
  commit(dir, 'src/a.mjs', 'three');
  sh(dir, ['commit', '-q', '--allow-empty', '-m', 'Add more\n\nKind: feature']);
  assert.equal(here(dir).next, 'v0.5.0');
});

test('each place that reads a version accepts a higher middle number', () => {
  assert.equal(newestTag(['v0.3.9', 'v0.4.0', 'v0.3.20']), 'v0.4.0');
  assert.equal(newestPublished(['0.3.9', '0.4.0', '0.3.20']), '0.4.0');
  const dir = mk('rd-version-');
  sh(dir, ['init', '-q', '-b', 'main']);
  commit(dir, 'src/a.mjs', 'one');
  sh(dir, ['tag', 'v0.4.0']);
  assert.equal(versionOf(dir), '0.4.0');
  assert.equal(decide({ tags: ['v0.4.0'], changed: ['src/a.mjs'], tagIsAncestor: true }).next, 'v0.4.1');
});

test('npmAhead names the missing GitHub release when the planned version is already on npm', () => {
  assert.match(npmAhead('0.3.22', ['0.3.21', '0.3.22']), /GitHub release v0\.3\.22 is missing/);
  assert.equal(npmAhead('0.3.23', ['0.3.21', '0.3.22']), null);
  assert.equal(npmAhead('v0.3.22', ['0.3.22']) !== null, true);
});

test('release.yml checks npm for the planned version before it publishes', async () => {
  const { readFileSync } = await import('node:fs');
  const y = readFileSync(new URL('../.github/workflows/release.yml', import.meta.url), 'utf8');
  const a = y.indexOf('release-due.mjs --check-npm');
  const b = y.indexOf('npm publish --provenance');
  assert.ok(a > 0 && b > a);
});
