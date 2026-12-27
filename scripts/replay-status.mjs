// The pass record of the replay: a commit status named `replay` on the exact commit the replay read. It holds the commit and the counts, never a
// repository name, a private word or a path. The replay runs on the owner's machine (it reads private names), the status is the only thing that leaves it.
import { spawnSync } from 'node:child_process';

const gh = (args) => {
  const r = spawnSync('gh', args, { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 120000 });
  if (r.status !== 0) throw new Error(`gh ${args[0]} failed`);
  return r.stdout;
};

// Success only when the replay passed, with no wrong block, on a tree with no change after the commit.
export function statusFor(t, { clean }) {
  if (!t || !t.ok || t.wrong || !clean) return { state: 'failure', description: 'the replay did not pass for this commit' };
  return { state: 'success', description: `replay passed: ${t.inARow} pushes in a row, ${t.streakMerges} with a merge, ${t.wrong} wrong` };
}

export function postStatus(repo, sha, { state, description }, run = gh) {
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('the commit must be the full 40-character id');
  run(['api', '-X', 'POST', `repos/${repo}/statuses/${sha}`, '-f', `state=${state}`, '-f', 'context=replay', '-f', `description=${description}`]);
}

// How many of the newest merged changes in a row have a replay success and a green ci on their head commit. `prs` is newest first.
export function countRow(repo, prs, run = gh) {
  let n = 0;
  for (const p of prs) {
    const sha = p.headRefOid;
    const status = JSON.parse(run(['api', `repos/${repo}/commits/${sha}/status`]));
    const checks = JSON.parse(run(['api', `repos/${repo}/commits/${sha}/check-runs`]));
    const replay = (status.statuses || []).find((s) => s.context === 'replay');
    const ci = (checks.check_runs || []).find((c) => c.name === 'ci');
    if (!replay || replay.state !== 'success' || !ci || ci.conclusion !== 'success') break;
    n++;
  }
  return n;
}
