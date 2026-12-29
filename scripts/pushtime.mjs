// The CI step "push-time": times the push screen on pushes of the usual shapes and fails when the middle time of any shape is over the limit.
// Shapes: a small change, a new branch, a merge of main, and a large push of many files. All content is made up.
// The private list and the remote answer from local stand-ins that wait a realistic time, so the time is the screen's own, not the network's.
//   node scripts/pushtime.mjs [--runs 5] [--limit-ms 5000] [--files 300] [--shapes small-change,large-push]
// It prints one line for each shape: the middle time and every time. Exit 1 when a shape is over the limit; exit 2 when it could not measure.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runPush, startAskRemote } from '../src/push.mjs';

const ZERO = '0'.repeat(40);
const ID = { name: 'time-bot', email: 'time-bot@users.noreply.github.com' };
export const SHAPES = ['small-change', 'new-branch', 'merge-of-main', 'large-push'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function git(cwd, args) {
  const env = { PATH: process.env.PATH, HOME: os.tmpdir(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: ID.name, GIT_AUTHOR_EMAIL: ID.email, GIT_COMMITTER_NAME: ID.name, GIT_COMMITTER_EMAIL: ID.email };
  const r = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args], { cwd, env, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed`);
  return r.stdout.trim();
}
const put = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
const save = (dir, msg) => { git(dir, ['add', '-A', '-f']); git(dir, ['commit', '-q', '-m', msg]); return git(dir, ['rev-parse', 'HEAD']); };

// A remote with a clean main, a clone of it, and the four pushes as the lines a pre-push hook gives.
export function build(root, { files = 300 } = {}) {
  const remote = path.join(root, 'remote.git'); const work = path.join(root, 'work');
  git(root, ['init', '-q', '--bare', '-b', 'main', remote]);
  fs.mkdirSync(work); git(work, ['init', '-q', '-b', 'main']);
  for (let i = 0; i < 20; i++) { put(work, `src/m${i}.mjs`, `export const m${i} = ${i};\n`); save(work, `main ${i}`); }
  git(work, ['remote', 'add', 'origin', remote]); git(work, ['push', '-q', 'origin', 'main']);
  const line = (ref, sha, rsha) => `refs/heads/${ref} ${sha} refs/heads/${ref} ${rsha}\n`;
  // small change: a second push of a branch with one new file.
  git(work, ['switch', '-q', '-c', 'small']); put(work, 'src/a.mjs', 'export const a = 1;\n'); const s1 = save(work, 'first');
  git(work, ['push', '-q', 'origin', 'small']);
  put(work, 'src/b.mjs', 'export const b = 2;\n'); const s2 = save(work, 'second');
  // new branch: two commits, the remote has none of the branch.
  git(work, ['switch', '-q', 'main']); git(work, ['switch', '-q', '-c', 'fresh']);
  put(work, 'src/c.mjs', 'export const c = 3;\n'); save(work, 'c'); put(work, 'src/d.mjs', 'export const d = 4;\n'); const f2 = save(work, 'd');
  // merge of main: main moved on the remote, the branch takes it in with a merge commit.
  git(work, ['switch', '-q', 'main']); git(work, ['switch', '-q', '-c', 'merging']); put(work, 'src/e.mjs', 'export const e = 5;\n'); const g1 = save(work, 'e');
  git(work, ['push', '-q', 'origin', 'merging']);
  git(work, ['switch', '-q', 'main']); put(work, 'src/main-new.mjs', 'export const n = 6;\n'); save(work, 'main moves'); git(work, ['push', '-q', 'origin', 'main']);
  git(work, ['switch', '-q', 'merging']); git(work, ['merge', '-q', '--no-edit', 'main']); const g2 = git(work, ['rev-parse', 'HEAD']);
  // large push: many files in one new branch.
  git(work, ['switch', '-q', 'main']); git(work, ['switch', '-q', '-c', 'large']);
  for (let i = 0; i < files; i++) put(work, `pkg/p${i % 10}/f${i}.mjs`, `export const f${i} = ${i};\nexport const label${i} = 'item ${i} of a made-up set';\n`);
  const l1 = save(work, 'many files');
  const lines = { 'small-change': line('small', s2, s1), 'new-branch': line('fresh', f2, ZERO), 'merge-of-main': line('merging', g2, g1), 'large-push': line('large', l1, ZERO) };
  return { remote, work, lines };
}

// One push of one shape: the stand-ins wait, then the screen runs. The time is from the start of the question to the verdict.
export async function timeOne({ w, shape, list, listDelayMs, remoteDelayMs, home }) {
  const env = { PATH: process.env.PATH, HOME: home, SPILLPROOF_HOME: home, SPILLPROOF_NO_ACTIVITY: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', SPILLPROOF_PRIVATE_LIST_COMMAND: `sleep ${listDelayMs / 1000}; cat '${list}'` };
  const t0 = process.hrtime.bigint();
  await sleep(remoteDelayMs);
  const remoteAnswer = await startAskRemote(w.work, w.remote, env);
  const res = runPush({ dir: w.work, lines: w.lines[shape], remote: 'origin', url: w.remote, opts: { remoteAnswer }, env });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  return { ms, res };
}

export const middle = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Every shape `runs` times (at least 5). Returns { ok, rows: [{ shape, median, times }], problems }.
export async function measure({ runs = 5, limitMs = 5000, files = 300, listDelayMs = 200, remoteDelayMs = 200, shapes = SHAPES, minRuns = 5, log = () => {} } = {}) {
  const problems = [];
  if (!(runs >= minRuns)) return { ok: false, rows: [], problems: [`fewer than ${minRuns} runs: the middle time needs at least ${minRuns}`] };
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pushtime-'));
  try {
    const list = path.join(root, 'private-list.txt'); fs.writeFileSync(list, 'zqxmadeupword\nhollowmadeupname\n');
    const w = build(path.join(fs.mkdirSync(path.join(root, 'repo')) || path.join(root, 'repo')), { files });
    const rows = [];
    for (const shape of shapes) {
      const times = [];
      for (let i = 0; i < runs; i++) {
        const home = fs.mkdtempSync(path.join(root, 'home-')); // a fresh cache each run: no push is faster for an earlier one
        const { ms, res } = await timeOne({ w, shape, list, listDelayMs, remoteDelayMs, home });
        if (!res.pass) { problems.push(`${shape}: the screen did not pass a clean push (${res.faults[0] || `${res.findings.length} findings`})`); break; }
        times.push(ms);
      }
      const median = times.length ? middle(times) : NaN;
      rows.push({ shape, median, times });
      log(`${shape}: middle ${(median / 1000).toFixed(2)}s over ${times.length} runs (${times.map((t) => (t / 1000).toFixed(2)).join(' ')})`);
      if (times.length === runs && median > limitMs) problems.push(`${shape}: the middle time ${(median / 1000).toFixed(2)}s is over the limit of ${limitMs / 1000}s`);
    }
    return { ok: problems.length === 0, rows, problems };
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? Number(process.argv[i + 1]) : d; };
  const at = process.argv.indexOf('--shapes');
  const shapes = at > 0 ? String(process.argv[at + 1]).split(',') : SHAPES;
  if (!shapes.every((s) => SHAPES.includes(s))) { console.error(`push-time: the shapes are ${SHAPES.join(', ')}`); process.exit(2); }
  const r = await measure({ shapes, runs: arg('runs', 5), limitMs: arg('limit-ms', 5000), files: arg('files', 300), log: (l) => console.log(l) });
  for (const p of r.problems) console.error(`push-time: ${p}`);
  process.exit(r.ok ? 0 : r.rows.length === shapes.length && r.rows.every((x) => x.times.length) ? 1 : 2);
}
