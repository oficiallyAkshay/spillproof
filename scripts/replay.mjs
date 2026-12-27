// Replays the pushes of past merged pull requests through the push screen, to find a refusal of everyday work before a real push is stopped.
// It pushes nothing: for each push it hands runPush the same inputs a pre-push hook gives (the branch before and after) and the remote's
// main as it was then, as the remote's own answer. The list of repositories, the private list and the results stay on the machine that runs it.
//   node scripts/replay.mjs --repos <file, one owner/name each> [--work <folder>] [--limit <pull requests per repository>]
//        [--judged <file>] [--reviewed <file>] [--min-pushes 100] [--min-merges 1] [--result <file>] [--post <owner/name>]
// --post writes the pass record: a commit status named `replay` on the commit it read (success only when the run passed on an unchanged tree).
// With no --repos it reads ~/.spillproof/repos.txt, else the public repositories of the signed-in GitHub account. It reads the newest pushes first
// and stops once 100 in a row (one or more with a merge) were read with no wrong block, then saves ~/.spillproof/replay.json.
// A refusal is a wrong block when main then already held its line (or its file, or its commit). Any other refusal is printed with rule, file and
// line and waits for two verdicts, the builder's (--judged) and a second reader's (--reviewed), as JSON lines {"key": "...", "verdict": "real"|"wrong"}.
// A find counts as real only when both say real; a dispute or a missing verdict counts against the run. The text of a line is never printed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runPush } from '../src/push.mjs';
import { git } from '../src/files.mjs';
import { readConfigured } from '../src/privaterules.mjs';
import { gitleaksFault } from '../src/gitleaks.mjs';
import { statusFor, postStatus } from './replay-status.mjs';

const ZERO = '0'.repeat(40);
const SHA = /^[0-9a-f]{40}$/;
const LARGE = 1 << 20;
const out = (dir, args) => { const r = git(dir, args); return r.status === 0 ? r.stdout.trim() : null; };
const isAncestor = (dir, a, b) => git(dir, ['merge-base', '--is-ancestor', a, b]).status === 0;
const has = (dir, sha) => Boolean(sha) && git(dir, ['cat-file', '-e', `${sha}^{commit}`]).status === 0;

// The remote's main at a time: the newest first-parent commit of the base branch that is not newer than the push, else the merge base.
export function mainAt(dir, baseRef, tip, when) {
  const r = git(dir, ['rev-list', '--first-parent', `--before=${when}`, '-n', '1', baseRef]);
  const found = r.status === 0 ? r.stdout.trim() : '';
  if (found) return found;
  return out(dir, ['merge-base', baseRef, tip]);
}

// The shapes a push has, as tags.
export function shapesOf(dir, { before, after, main, tipsSoFar }) {
  const tags = new Set();
  tags.add(before === ZERO ? 'new-branch' : 'second-push');
  if (before !== ZERO && !isAncestor(dir, before, after)) tags.add(before && has(dir, before) ? 'force-push' : 'rewrite');
  const merges = (out(dir, ['rev-list', '--merges', '--count', after, '--not', main]) || '0') | 0;
  const own = out(dir, ['rev-list', '--merges', '--count', '--first-parent', after, '--not', main]) || '0';
  if (merges > 0) tags.add('merge');
  if ((own | 0) >= 2 || merges >= 2) tags.add('two-merges');
  const base = out(dir, ['merge-base', after, main]);
  if (base && base !== main && (out(dir, ['rev-list', '--count', `${base}..${main}`]) | 0) > 0) tags.add('old-main');
  const range = before !== ZERO && has(dir, before) ? [before, after] : [main, after];
  const names = git(dir, ['diff-tree', '-r', '-M', '--name-status', '--no-commit-id', range[0], range[1]]);
  for (const l of (names.stdout || '').split('\n')) { if (l.startsWith('R')) tags.add('rename'); if (l.startsWith('D')) tags.add('delete'); }
  const big = git(dir, ['diff-tree', '-r', '--no-commit-id', '--raw', '-z', range[0], range[1]]);
  for (const m of (big.stdout || '').split('\0')) {
    const f = m.split(' ')[3]; if (!f || /^0+$/.test(f)) continue;
    const sz = git(dir, ['cat-file', '-s', f]); if (sz.status === 0 && Number(sz.stdout) >= LARGE) { tags.add('large-file'); break; }
  }
  // Main holds the whole change already (a squash that main took): the change against main is empty.
  const files = (git(dir, ['diff', '--name-only', base || main, after]).stdout || '').split('\n').filter(Boolean);
  if (files.length && git(dir, ['diff', '--quiet', main, after, '--', ...files]).status === 0) tags.add('main-took-it');
  return tags;
}

// One push: the tips, the remote's main then, and the branch the remote held. Returns { result, merge, tags }; never pushes.
export function replayPush({ dir, repo = '', before, after, main, branch = 'feature', lines, opts = {}, env = process.env }) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'replay-home-'));
  try {
    const rows = [`ref: refs/heads/main\tHEAD`, `${main}\tHEAD`, `${main}\trefs/heads/main`];
    if (before !== ZERO) rows.push(`${before}\trefs/heads/${branch}`);
    const e = { ...env, SPILLPROOF_HOME: home, SPILLPROOF_FINDINGS_DIR: path.join(home, 'findings') };
    const res = runPush({
      dir, lines: `refs/heads/${branch} ${after} refs/heads/${branch} ${before}\n`, url: 'replay:remote',
      opts: { ...opts, owner: repo.split('/')[1] ? repo.split('/')[0] : undefined, remoteAnswer: { status: 0, stdout: `${rows.join('\n')}\n` } }, env: e,
    });
    const merge = (out(dir, ['rev-list', '--merges', '--count', after, '--not', main, ...(before !== ZERO && has(dir, before) ? [before] : [])]) | 0) > 0;
    return { result: res, merge, lines };
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
}

// Does main (then) already hold what a finding names? A line of its own file, the file itself, or the commit.
export function heldByMain(dir, main, finding) {
  const m = /^history:([0-9a-f]{8}):(.*)$/.exec(finding.file);
  if (m) {
    const full = out(dir, ['rev-parse', '--verify', '-q', `${m[1]}^{commit}`]);
    if (!full) return false;
    if (finding.line === 0) return git(dir, ['cat-file', '-e', `${main}:${m[2]}`]).status === 0 || isAncestor(dir, full, main);
    const here = git(dir, ['show', `${full}:${m[2]}`]); const there = git(dir, ['show', `${main}:${m[2]}`]);
    if (here.status !== 0) return false;
    const text = here.stdout.split('\n')[finding.line - 1];
    return text !== undefined && there.status === 0 && there.stdout.split('\n').includes(text);
  }
  const c = /^commit:([0-9a-f]{8})$/.exec(finding.file);
  if (c) { const full = out(dir, ['rev-parse', '--verify', '-q', `${c[1]}^{commit}`]); return Boolean(full) && isAncestor(dir, full, main); }
  return false;
}

export const keyOf = (repo, pr, f) => `${repo}#${pr}#${f.rule}#${f.file}#${f.line}`;

function readVerdicts(file) {
  const map = new Map();
  if (!file) return map;
  for (const l of fs.readFileSync(file, 'utf8').split('\n')) { if (!l.trim()) continue; const j = JSON.parse(l); map.set(j.key, j.verdict); }
  return map;
}

// The tally. `pushes` is [{ repo, pr, dir, before, after, main, branch }].
export function replayAll(pushes, { opts, env = process.env, judged = new Map(), reviewed = new Map(), min = { pushes: 100, merges: 1 }, stop = false, log = () => {} }) {
  const t = { read: 0, inARow: 0, streakMerges: 0, merges: 0, errors: 0, gaps: 0, skipped: 0, wrong: 0, real: 0, unjudged: 0, shapes: {}, refusals: [], problems: [] };
  const lst = readConfigured({ command: opts.privateListCommand || env.SPILLPROOF_PRIVATE_LIST_COMMAND, sources: opts.privateSources, lines: opts.privateLines }, env);
  if (!lst || lst.fault) t.problems.push('the private list is not loaded');
  if (gitleaksFault()) t.problems.push('gitleaks is not loaded');
  if (t.problems.length) return finish(t, min);
  const o = { ...opts, privateLines: lst.lines };
  for (const p of pushes) {
    // A merged pull request whose branch is gone (deleted, never fetchable) cannot be read: it breaks the row, and only counts against the run when the row is reached.
    if (p.gap) { t.gaps++; t.inARow = 0; t.streakMerges = 0; continue; }
    let r;
    try { r = replayPush({ ...p, opts: o, env }); } catch (e) { t.errors++; log(`error ${p.repo}#${p.pr}: ${String(e && e.message).slice(0, 120)}`); continue; }
    // A push the screen could not read is not a read push, whatever it says.
    const unread = r.result.findings.find((f) => f.rule === 'history-unreadable');
    if (unread) { t.errors++; log(`not read ${p.repo}#${p.pr}: history unreadable`); continue; }
    if (r.result.faults.length) { t.errors++; log(`not read ${p.repo}#${p.pr}: ${r.result.faults[0]}`); continue; }
    t.read++; t.inARow++; if (r.merge) { t.merges++; t.streakMerges++; }
    const broke = () => { t.inARow = 0; t.streakMerges = 0; };
    for (const s of p.tags || []) t.shapes[s] = (t.shapes[s] || 0) + 1;
    for (const f of r.result.findings) {
      if (heldByMain(p.dir, p.main, f)) { t.wrong++; broke(); t.refusals.push({ ...f, repo: p.repo, pr: p.pr, verdict: 'wrong (main held it)' }); continue; }
      const k = keyOf(p.repo, p.pr, f); const a = judged.get(k); const b = reviewed.get(k);
      let verdict = 'unjudged';
      if (a === 'real' && b === 'real') { t.real++; verdict = 'real'; }
      else if (a === 'wrong' || b === 'wrong' || (a && b && a !== b)) { t.wrong++; broke(); verdict = 'wrong'; }
      else { t.unjudged++; broke(); }
      t.refusals.push({ ...f, repo: p.repo, pr: p.pr, key: k, verdict });
    }
    if (stop && t.inARow >= min.pushes && t.streakMerges >= min.merges) break;
  }
  return finish(t, min);
}

function finish(t, min) {
  if (!t.problems.length) {
    if (t.inARow < min.pushes) t.problems.push(`only ${t.inARow} pushes read in a row, ${min.pushes} needed`);
    if (t.streakMerges < min.merges) t.problems.push(`only ${t.streakMerges} pushes with a merge in that row, ${min.merges} needed`);
  }
  if (t.errors) t.problems.push(`${t.errors} push${t.errors === 1 ? '' : 'es'} errored, timed out or were skipped, so they are not counted as read`);
  if (t.skipped) t.problems.push(`${t.skipped} pushes skipped`);
  if (t.unjudged) t.problems.push(`${t.unjudged} refusals have no verdict from both readers`);
  if (t.wrong) t.problems.push(`${t.wrong} wrong blocks`);
  t.ok = t.problems.length === 0;
  return t;
}

export const summary = (t) => [
  `pushes read in a row: ${t.inARow}`, `pushes read: ${t.read}`, `pushes with a merge: ${t.streakMerges}`, `wrong blocks: ${t.wrong}`, `real finds: ${t.real}`,
  ...(t.unjudged ? [`refusals without both verdicts: ${t.unjudged}`] : []),
  `shapes: ${Object.entries(t.shapes).sort().map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`,
  ...t.refusals.filter((r) => r.verdict !== 'real').map((r) => `refusal ${r.verdict}: ${r.key || `${r.repo}#${r.pr}#${r.rule}#${r.file}#${r.line}`}`),
  ...t.problems.map((p) => `FAIL: ${p}`), t.ok ? 'OK' : 'FAIL',
];

// ---- the real past: merged pull requests of GitHub repositories, read with gh and a bare clone ----
const gh = (args) => { const r = spawnSync('gh', args, { encoding: 'utf8', maxBuffer: 1 << 28, timeout: 600000 }); if (r.status !== 0) throw new Error(`gh ${args[0]} failed`); return r.stdout; };

// The pushes of one merged pull request: one for each merge of main into the branch, and the last one. The first is a new branch.
export function pushesOf(dir, { repo, number, baseRef, headSha }) {
  const list = (out(dir, ['rev-list', '--reverse', '--topo-order', headSha, '--not', baseRef]) || '').split('\n').filter(Boolean);
  if (!list.length) return [];
  const tips = [];
  for (const c of list) {
    const parents = (out(dir, ['rev-list', '--parents', '-n', '1', c]) || '').split(' ').length - 1;
    if (parents > 1) tips.push(c);
  }
  if (tips[tips.length - 1] !== headSha) tips.push(headSha);
  const pushes = []; let before = ZERO;
  for (const after of tips) {
    const when = out(dir, ['log', '-1', '--format=%cI', after]);
    const main = mainAt(dir, baseRef, after, when);
    if (!main || !has(dir, after)) continue;
    pushes.push({ repo, pr: number, dir, before, after, main, branch: `pr-${number}`, tags: [...shapesOf(dir, { before, after, main })] });
    before = after;
  }
  return pushes;
}

export function collect({ repos, work, limit, log = () => {} }) {
  const all = []; const problems = [];
  for (const repo of repos) {
    const dir = path.join(work, repo.replace('/', '__') + '.git');
    try {
      if (!fs.existsSync(dir)) gh(['repo', 'clone', repo, dir, '--', '--mirror', '--quiet']);
      else git(dir, ['fetch', '-q', '--prune', 'origin']);
      const prs = JSON.parse(gh(['pr', 'list', '-R', repo, '--state', 'merged', '--limit', String(limit), '--json', 'number,baseRefName,headRefOid,mergedAt']));
      for (const p of prs) {
        const head = has(dir, p.headRefOid) ? p.headRefOid : out(dir, ['rev-parse', '--verify', '-q', `refs/pull/${p.number}/head`]);
        if (!head) { all.push({ gap: true, repo, pr: p.number, mergedAt: p.mergedAt || '', order: 0 }); continue; }
        all.push(...pushesOf(dir, { repo, number: p.number, baseRef: `refs/heads/${p.baseRefName}`, headSha: head }).map((x, i) => ({ ...x, mergedAt: p.mergedAt || '', order: i })));
      }
      log(`read ${repo}: ${all.length} pushes so far`);
    } catch { problems.push(`${repo}: could not be read`); }
  }
  // Newest merged pull request first; the pushes of one pull request stay in the order they were made.
  all.sort((x, y) => (y.mergedAt > x.mergedAt ? 1 : y.mergedAt < x.mergedAt ? -1 : x.repo === y.repo && x.pr === y.pr ? x.order - y.order : y.pr - x.pr));
  return { pushes: all, problems };
}

// The saved result: what the card counts. A run that fails or is cut short leaves 0, never a higher count.
export function saveResult(file, { commit, inARow, merges, wrong }, at = new Date().toISOString()) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ commit, at, inARow, merges, wrong }) + '\n');
}

// The repositories to replay: a file on this machine, else the public repositories of the signed-in GitHub account.
export function defaultRepos(home = os.homedir(), run = gh) {
  const f = path.join(home, '.spillproof', 'repos.txt');
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const me = run(['api', 'user', '--jq', '.login']).trim();
  return JSON.parse(run(['repo', 'list', me, '--visibility', 'public', '--source', '--no-archived', '--limit', '200', '--json', 'nameWithOwner'])).map((r) => r.nameWithOwner);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2); const arg = (n, d) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : d; };
  const resultFile = arg('result', path.join(os.homedir(), '.spillproof', 'replay.json'));
  const head = git(path.dirname(fileURLToPath(import.meta.url)), ['rev-parse', 'HEAD']);
  const commit = head.status === 0 ? head.stdout.trim() : 'unknown';
  const save = (t) => saveResult(resultFile, { commit, inARow: t && t.ok ? t.inARow : 0, merges: t && t.ok ? t.streakMerges : 0, wrong: t ? t.wrong : 0 });
  save(null); // a run that is cut short leaves 0
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { save(null); process.exit(130); });
  let t;
  try {
    const reposFile = arg('repos');
    const repos = reposFile ? fs.readFileSync(reposFile, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : defaultRepos();
    const work = arg('work', fs.mkdtempSync(path.join(os.tmpdir(), 'replay-')));
    const { pushes, problems } = collect({ repos, work, limit: Number(arg('limit', '40')), log: (l) => console.error(l) });
    t = replayAll(pushes, { opts: {}, judged: readVerdicts(arg('judged')), reviewed: readVerdicts(arg('reviewed')), stop: true, min: { pushes: Number(arg('min-pushes', '100')), merges: Number(arg('min-merges', '1')) }, log: (l) => console.error(l) });
    t.errors += problems.length; if (problems.length) { t.problems.push(...problems.map((p) => `repository not read: ${p}`)); t.ok = false; }
  } catch (e) { console.error(`FAIL: ${String(e && e.message).slice(0, 200)}`); save(null); if (arg('post') && /^[0-9a-f]{40}$/.test(commit)) { try { postStatus(arg('post'), commit, statusFor(null, { clean: false })); } catch { /* the failure is already printed */ } } process.exit(1); }
  for (const l of summary(t)) console.log(l);
  save(t);
  const target = arg('post');
  if (target && /^[0-9a-f]{40}$/.test(commit)) {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    const clean = git(dir, ['status', '--porcelain']).stdout.trim() === '';
    try { postStatus(target, commit, statusFor(t, { clean })); } catch (e) { console.error(`FAIL: ${String(e && e.message).slice(0, 200)}`); process.exit(1); }
  }
  process.exit(t.ok ? 0 : 1);
}
