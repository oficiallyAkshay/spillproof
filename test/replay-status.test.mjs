// The pass record of the replay: a GitHub commit status named `replay` on the exact commit it read, and the count the card shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { statusFor, postStatus, countRow } from '../scripts/replay-status.mjs';

const SHA = 'a'.repeat(40);
const pass = { ok: true, inARow: 120, streakMerges: 4, wrong: 0, read: 130 };

test('a passing run on a clean tree is a success with counts only', () => {
  const s = statusFor(pass, { clean: true });
  assert.equal(s.state, 'success');
  assert.match(s.description, /120 pushes in a row, 4 with a merge, 0 wrong/);
  assert.ok(s.description.length <= 140);
});
test('a failed run, a run with wrong blocks and a changed tree are never a success', () => {
  assert.equal(statusFor({ ...pass, ok: false }, { clean: true }).state, 'failure');
  assert.equal(statusFor({ ...pass, wrong: 1 }, { clean: true }).state, 'failure');
  assert.equal(statusFor(pass, { clean: false }).state, 'failure');
  assert.equal(statusFor(null, { clean: true }).state, 'failure');
});
test('postStatus writes the context replay on the commit and nothing else private', () => {
  const calls = [];
  postStatus('own/repo', SHA, statusFor(pass, { clean: true }), (args) => { calls.push(args); return ''; });
  assert.equal(calls.length, 1);
  assert.ok(calls[0].includes(`repos/own/repo/statuses/${SHA}`));
  assert.ok(calls[0].includes('context=replay') && calls[0].includes('state=success'));
  assert.throws(() => postStatus('own/repo', 'abc', {}, () => ''), /40-character/);
});
test('the card counts the newest merged changes in a row with a replay success and a green ci', () => {
  const prs = [1, 2, 3, 4].map((n) => ({ number: n, headRefOid: String(n).repeat(40) }));
  const fake = (replay, ci) => (args) => {
    const sha = args.find((a) => /\/commits\/[0-9a-f]{40}\//.test(a)).match(/([0-9a-f]{40})/)[1];
    return args.some((a) => a.endsWith('/status')) ? JSON.stringify({ statuses: [{ context: 'replay', state: replay[sha] || 'pending' }] }) : JSON.stringify({ check_runs: [{ name: 'ci', conclusion: ci[sha] || 'failure' }] });
  };
  const ok = { ['1'.repeat(40)]: 'success', ['2'.repeat(40)]: 'success', ['4'.repeat(40)]: 'success' };
  assert.equal(countRow('own/repo', prs, fake(ok, ok)), 2);
  assert.equal(countRow('own/repo', prs, fake({}, ok)), 0);
});
