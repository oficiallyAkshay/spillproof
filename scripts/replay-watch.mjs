// Runs the replay for each open pull request, and for the newest merged commits that have no `replay` status, on the machine that holds the private names.
//   node scripts/replay-watch.mjs --repo <owner/name> --clone <a clone of it> [--work <folder>] [--catch-up 10]   (--catch-up 0 reads open pull requests only)
// For each head commit with no finished `replay` status it posts `pending`, checks the exact commit out in its own worktree, runs that checkout's
// `scripts/replay.mjs --post` (the only writer of `success`) and then reads the status back: a status still `pending` becomes `failure`.
// A commit whose checkout has no replay writer cannot be replayed on its own: it is listed, and gets no status. The status holds the commit and counts only.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { postStatus } from './replay-status.mjs';
import { scanNewest } from './own-scan.mjs';

const SHA = /^[0-9a-f]{40}$/;
const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 3600000, ...opts });
const gh = (args) => { const r = sh('gh', args, { timeout: 120000 }); if (r.status !== 0) throw new Error(`gh ${args[0]} failed`); return r.stdout; };

// The state of the `replay` status of a commit: success, failure, pending or null.
export function replayState(repo, sha, run = gh) {
  const s = JSON.parse(run(['api', `repos/${repo}/commits/${sha}/status`]));
  const r = (s.statuses || []).find((x) => x.context === 'replay');
  return r ? r.state : null;
}

// The commits to read: heads of open pull requests, then the newest merged commits of the default branch, each with no finished replay status.
export function wanted(repo, { catchUp = 10, run = gh } = {}) {
  const open = JSON.parse(run(['pr', 'list', '-R', repo, '--state', 'open', '--json', 'number,headRefOid']));
  const merged = catchUp < 1 ? [] : JSON.parse(run(['pr', 'list', '-R', repo, '--state', 'merged', '--limit', String(catchUp), '--json', 'number,mergeCommit']));
  const list = [
    ...open.map((p) => ({ kind: 'open', pr: p.number, sha: p.headRefOid })),
    ...merged.filter((p) => p.mergeCommit && p.mergeCommit.oid).map((p) => ({ kind: 'merged', pr: p.number, sha: p.mergeCommit.oid })),
  ].filter((w) => SHA.test(w.sha));
  const seen = new Set();
  return list.filter((w) => { if (seen.has(w.sha)) return false; seen.add(w.sha); const st = replayState(repo, w.sha, run); return st !== 'success' && st !== 'failure'; });
}

// One commit. Returns 'success' | 'failure' | 'cannot'. `exec` runs the replay writer in the checkout and returns its exit code.
export function replayCommit(repo, sha, { checkout, exec, run = gh }) {
  if (!SHA.test(sha)) throw new Error('the commit must be the full 40-character id');
  const dir = checkout(sha);
  try {
    if (!fs.existsSync(path.join(dir, 'scripts', 'replay.mjs')) || !fs.readFileSync(path.join(dir, 'scripts', 'replay.mjs'), 'utf8').includes('--post')) return 'cannot';
    postStatus(repo, sha, { state: 'pending', description: 'the replay is running' }, run);
    let code = 1;
    try { code = exec(dir); } catch { code = 1; }
    // The writer posts success or failure for the commit it read. Anything else (a crash, a cut run) is a failure, never a success.
    const st = replayState(repo, sha, run);
    if (st === 'success' && code === 0) return 'success';
    postStatus(repo, sha, { state: 'failure', description: 'the replay did not pass for this commit' }, run);
    return 'failure';
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

function realCheckout(clone, work) {
  return (sha) => {
    const dir = fs.mkdtempSync(path.join(work, 'wt-'));
    fs.rmSync(dir, { recursive: true, force: true });
    const r = sh('git', ['-C', clone, 'worktree', 'add', '--detach', dir, sha]);
    if (r.status !== 0) { sh('git', ['-C', clone, 'fetch', '-q', 'origin', '+refs/pull/*/head:refs/remotes/origin/pull/*']); const r2 = sh('git', ['-C', clone, 'worktree', 'add', '--detach', dir, sha]); if (r2.status !== 0) throw new Error('commit not available'); }
    return dir;
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2); const arg = (n, d) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : d; };
  const repo = arg('repo'); const clone = arg('clone');
  if (!repo || !clone) { console.error('usage: replay-watch.mjs --repo owner/name --clone <folder> [--work <folder>] [--catch-up 10]'); process.exit(2); }
  const work = arg('work', fs.mkdtempSync(path.join(os.tmpdir(), 'replay-watch-')));
  sh('git', ['-C', clone, 'fetch', '-q', 'origin', '+refs/heads/*:refs/remotes/origin/*', '+refs/pull/*/head:refs/remotes/origin/pull/*']);
  const exec = (dir) => sh('node', ['scripts/replay.mjs', '--post', repo, ...(arg('repos') ? ['--repos', arg('repos')] : [])], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] }).status;
  const cannot = []; let bad = 0;
  for (const w of wanted(repo, { catchUp: Number(arg('catch-up', '10')) })) {
    let r;
    try { r = replayCommit(repo, w.sha, { checkout: realCheckout(clone, work), exec }); } catch { r = 'failure'; }
    console.log(`${w.kind} change ${w.pr}: replay ${r}`);
    if (r === 'cannot') cannot.push(w.pr); else if (r !== 'success') bad++;
  }
  // --own-scan <audits.mjs> --audits-file <audits.json>: the newest release tag with no own-scan record of its version gets one history audit, recorded with its tag.
  if (arg('own-scan')) {
    const read = () => { try { return JSON.parse(fs.readFileSync(arg('audits-file'), 'utf8')); } catch { return null; } };
    const audit = (sha) => {
      const dir = realCheckout(clone, work)(sha);
      try {
        const r = sh('node', ['bin/spillproof.mjs', '--audit', '.', '--json'], { cwd: dir });
        const j = JSON.parse(r.stdout || '{}');
        return { finds: Number(j.finds ?? 0), unread: Array.isArray(j.unreadable) ? j.unreadable.length : 1 };
      } finally { fs.rmSync(dir, { recursive: true, force: true }); sh('git', ['-C', clone, 'worktree', 'prune']); }
    };
    const record = (x) => { if (sh('node', [arg('own-scan'), 'record', '--version', x.version, '--finds', String(x.finds), '--unread', String(x.unread)]).status !== 0) throw new Error('record failed'); };
    try { console.log(`own scan: ${scanNewest(repo, { read, audit, record })}`); } catch { console.log('own scan: failed'); bad++; }
  }
  if (cannot.length) console.log(`cannot be replayed on its own (no replay writer in that commit): ${cannot.join(', ')}`);
  process.exit(bad ? 1 : 0);
}
