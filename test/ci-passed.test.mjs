// A release publishes only code that ci passed: at once when the pull request tested exactly the merged code, else after the commit's own ci run.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, sh } from './helpers.mjs';
import { ciPassed } from '../scripts/ci-passed.mjs';

const commit = (dir, file, text) => { fs.writeFileSync(path.join(dir, file), text); sh(dir, ['add', file]); sh(dir, ['commit', '-q', '-m', `change ${file}`]); return sh(dir, ['rev-parse', 'HEAD']).trim(); };

// main has `before`; the pull request adds one commit; the merge writes it again as a new commit with the same files (a rebase merge).
function merged({ behind = false, edited = false } = {}) {
  const dir = mk('cp-');
  sh(dir, ['init', '-q', '-b', 'main']);
  const base = commit(dir, 'a', 'one');
  sh(dir, ['switch', '-q', '-c', 'work']);
  const head = commit(dir, 'b', 'two');
  sh(dir, ['switch', '-q', 'main']);
  const before = behind ? commit(dir, 'c', 'main moved') : base;
  fs.writeFileSync(path.join(dir, 'b'), edited ? 'other' : 'two');
  sh(dir, ['add', 'b']); sh(dir, ['commit', '-q', '-m', 'merged']);
  return { dir, head, before, sha: sh(dir, ['rev-parse', 'HEAD']).trim() };
}

// GitHub's answers: the `ci` job of the pull request and of the push, each a list that is read one by one (the last one stays).
function github({ sha, head }, { pr = ['success'], push = [], name = 'ci' }) {
  const asked = []; const left = { [head]: [...pr], [sha]: [...push] };
  const api = async (url) => {
    asked.push(url);
    if (url.endsWith('/pulls')) return [{ number: 7, merged_at: 'x', merge_commit_sha: sha, head: { sha: head } }];
    const m = /head_sha=(\w+)&event=(\w+)/.exec(url);
    if (m) return { workflow_runs: left[m[1]].length ? [{ id: m[1] === head ? 1 : 2, head_sha: m[1], event: m[2], status: 'in_progress' }] : [] };
    const list = left[/runs\/1\//.test(url) ? head : sha];
    const now = list.length > 1 ? list.shift() : list[0];
    return { jobs: [{ name, status: now === 'waiting' ? 'in_progress' : 'completed', conclusion: now === 'waiting' ? null : now }] };
  };
  return { api, asked };
}
const ask = async (m, answers, more = {}) => {
  const g = github(m, answers); const cwd = process.cwd(); process.chdir(m.dir);
  try { return { ...await ciPassed({ api: g.api, repo: 'o/r', commit: m.sha, before: m.before, waitMs: 200, everyMs: 1, ...more }), asked: g.asked }; } finally { process.chdir(cwd); }
};

test('the same code as a passed pull request is released at once, with no wait for the ci run of main', async () => {
  const r = await ask(merged(), {});
  assert.equal(r.ok, true); assert.match(r.why, /pull request 7/);
  assert.ok(!r.asked.some((u) => /event=push/.test(u)));
});

test('a pull request that was behind main, or whose files differ, proves nothing: the ci run of the commit decides', async () => {
  for (const m of [merged({ behind: true }), merged({ edited: true })]) {
    assert.equal((await ask(m, { push: ['failure'] })).ok, false);
    const r = await ask(m, { push: ['waiting', 'success'] });
    assert.equal(r.ok, true); assert.match(r.why, /this commit/);
  }
});

test('a pull request that did not pass proves nothing', async () => {
  for (const pr of [['failure'], ['cancelled'], ['waiting'], []]) assert.equal((await ask(merged(), { pr, push: ['failure'] })).ok, false);
});

test('a start by hand has no push, so it reads the ci run of the commit', async () => {
  assert.equal((await ask(merged(), { push: ['success'] }, { before: '' })).ok, true);
  assert.equal((await ask(merged(), { push: ['failure'] }, { before: '' })).ok, false);
});

test('no ci job, a job with another name and no answer in time are never a pass', async () => {
  assert.equal((await ask(merged(), { pr: [], push: [] })).ok, false);
  assert.equal((await ask(merged(), { push: ['success'], name: 'test (part 1)' })).ok, false);
  assert.equal((await ask(merged(), { pr: ['failure'], push: ['waiting'] })).ok, false);
});

test('the release workflow asks this before it publishes, and runs no test itself', () => {
  const rel = fs.readFileSync(path.join(ROOT, '.github/workflows/release.yml'), 'utf8');
  assert.ok(rel.indexOf('node scripts/ci-passed.mjs') > 0 && rel.indexOf('node scripts/ci-passed.mjs') < rel.indexOf('npm publish'));
  assert.doesNotMatch(rel, /node --test|continue-on-error|always\(\)/);
});
