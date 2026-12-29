// The release publishes only code that the required `ci` job passed. This script answers that for one commit, and runs no test itself.
//   node scripts/ci-passed.mjs --repo <owner/name> --commit <sha> [--before <the tip of main before the push>]
// 1. The pull request: when the merged commit holds the very files its pull request held (the same git tree), and that pull request already
//    held the tip of main it was merged into, its ci run tested exactly this code. A passed `ci` job there is enough, and the release starts at once.
// 2. Else the ci run of the commit itself, on main: the script waits for its `ci` job.
// Only the `ci` job of .github/workflows/ci.yml counts, never another check with that name. Exit 0: passed. Exit 1: failed, or no answer in time.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { OID } from '../src/oid.mjs';

const SHA = OID;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function git(args) {
  const r = spawnSync('git', args, { encoding: 'utf8' });
  return { ok: r.status === 0, out: (r.stdout || '').trim() };
}
const tree = (sha) => { const r = git(['rev-parse', '--verify', `${sha}^{tree}`]); return r.ok ? r.out : null; };

// The pull request head `head` was tested as exactly the code of `commit`: the same files, on top of the tip main had before the merge.
function sameCode({ commit, before, head }) {
  if (![commit, before, head].every((s) => SHA.test(s || ''))) return false;
  const [a, b] = [tree(commit), tree(head)];
  return !!a && a === b && git(['merge-base', '--is-ancestor', before, head]).ok;
}

// 'success', 'failure' or 'waiting' for the `ci` job of the newest ci run of a commit, for one event.
async function ciJob({ api, repo, sha, event }) {
  const { workflow_runs: runs = [] } = await api(`/repos/${repo}/actions/workflows/ci.yml/runs?head_sha=${sha}&event=${event}&per_page=20`);
  const run = runs.filter((r) => r.head_sha === sha && r.event === event).sort((a, b) => b.id - a.id)[0];
  if (!run) return 'waiting';
  const { jobs = [] } = await api(`/repos/${repo}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`);
  const job = jobs.find((j) => j.name === 'ci');
  if (job?.status === 'completed') return job.conclusion === 'success' ? 'success' : 'failure';
  return run.status === 'completed' ? 'failure' : 'waiting';
}

async function pullRequestPassed({ api, repo, commit, before }) {
  if (!SHA.test(before || '')) return null;
  const pulls = await api(`/repos/${repo}/commits/${commit}/pulls`);
  const pr = pulls.find((p) => p.merged_at && p.merge_commit_sha === commit);
  if (!pr) return null;
  git(['fetch', '--quiet', 'origin', `refs/pull/${pr.number}/head`]);
  if (!sameCode({ commit, before, head: pr.head.sha })) return null;
  return (await ciJob({ api, repo, sha: pr.head.sha, event: 'pull_request' })) === 'success' ? pr.number : null;
}

// -> { ok, why }
export async function ciPassed({ api, repo, commit, before, waitMs = 20 * 60 * 1000, everyMs = 5000, log = () => {} }) {
  try {
    const n = await pullRequestPassed({ api, repo, commit, before });
    if (n) return { ok: true, why: `ci passed on pull request ${n} with exactly this code` };
  } catch (e) { log(`the pull request could not be read (${e.message}): the ci run of the commit decides`); }
  log('waiting for the ci run of this commit');
  const end = Date.now() + waitMs;
  for (;;) {
    let state = 'waiting';
    try { state = await ciJob({ api, repo, sha: commit, event: 'push' }); } catch (e) { log(`ci could not be read (${e.message}): trying again`); }
    if (state === 'success') return { ok: true, why: 'ci passed on this commit' };
    if (state === 'failure') return { ok: false, why: 'ci did not pass on this commit: nothing is published' };
    if (Date.now() >= end) return { ok: false, why: 'ci gave no result in time: nothing is published' };
    await sleep(everyMs);
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${fs.realpathSync(process.argv[1])}`).href) {
  const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : ''; };
  const api = async (path) => {
    const res = await fetch(`${process.env.GITHUB_API_URL || 'https://api.github.com'}${path}`, { headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    return res.json();
  };
  const r = await ciPassed({ api, repo: arg('repo'), commit: arg('commit'), before: arg('before'), log: (l) => console.log(l) });
  console.log(r.why);
  process.exit(r.ok ? 0 : 1);
}
