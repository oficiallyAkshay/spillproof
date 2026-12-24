import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { plantRoot } from './plants.mjs';
import { makeTextScanner } from '../src/content.mjs';
import { lineAllowed, fileRuleAllowed } from '../src/policy.mjs';
import { runGate } from '../src/gate.mjs';

export const FX = path.join(ROOT, 'fixtures');
// The planted leaks, the policy plants and the test word list are not stored: plants.mjs puts them together for this process.
export const PLANTS = plantRoot();
export const TEST_LIST = path.join(PLANTS, 'test-wordlist.hashes');
export const A2 = path.join(PLANTS, 'a2');
export const J2B = path.join(PLANTS, 'j2b');
export const STRANGER_LEAKS = path.join(PLANTS, 'stranger', 'leaks');
// The frozen test list, copied now: a push refuses a list more than two days old, and the frozen file keeps its checkout time.
export const freshList = () => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lg-list-')), 'wordlist.hashes'); fs.copyFileSync(TEST_LIST, f); return f; };
export const mk = (p = 'lg-') => fs.mkdtempSync(path.join(os.tmpdir(), p));
export const GIT_ENV = { PATH: process.env.PATH, HOME: os.tmpdir(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
export const OK_ID = { name: 'test-bot', email: 'test-bot@users.noreply.github.com' };
// The suite runs the identity check with an allowed set (the strict form): every name and email must be in it.
export const OK_SET = { allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email] };

export function sh(cwd, args, id = OK_ID, extraEnv = {}) {
  const env = { ...GIT_ENV, GIT_AUTHOR_NAME: id.name, GIT_AUTHOR_EMAIL: id.email, GIT_COMMITTER_NAME: id.name, GIT_COMMITTER_EMAIL: id.email, ...extraEnv };
  const r = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args], { cwd, env, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed`);
  return r.stdout;
}

// Copies overlay trees into a fresh directory; optionally makes it a git repo with one commit.
export function candidate(trees, { git = true, id = OK_ID } = {}) {
  const dir = mk('cand-');
  for (const t of trees) fs.cpSync(t, dir, { recursive: true });
  if (git) { sh(dir, ['init', '-q', '-b', 'main']); sh(dir, ['add', '-A', '-f'], id); sh(dir, ['commit', '-q', '-m', 'add files'], id); }
  return dir;
}

// A fixed file list in place of `npm pack`: a gate test that does not check the shipped package skips npm.
// A test of the shipped package passes REAL_PACK to run the real `npm pack`.
export const fixturePack = () => ({ shipped: [], mode: 'fixture list', issues: [] });
export const REAL_PACK = { packList: undefined };
export const gateOpts = (o = {}) => ({ findingsDir: mk('find-'), testWordlist: TEST_LIST, noRealWordlist: true, packList: fixturePack, ...OK_SET, ...o });
export const CLEAN = path.join(FX, 'clean', 'tree');
export const leaks = () => fs.readdirSync(path.join(PLANTS, 'leaks')).sort();
export const leakDir = (n) => path.join(PLANTS, 'leaks', n);

// Rule-level allowance checks (no gate run). A path an allowance glob matches: "**/" dropped, a trailing "/**" a file below it, "*" a name.
export const sampleOf = (glob) => glob.replace(/\*\*\//g, '').replace(/\/\*\*$/, '/x.md').replace(/\*/g, 'x');
// The gate's line check on every file of a folder: "rule@file:line" for each text rule that fires and no line or file allowance waives.
export function lineRules(dir, policy) {
  const scan = makeTextScanner({ policy }); const out = [];
  (function rec(rel) {
    for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
      const f = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { rec(f); continue; }
      fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((l, i) => {
        for (const r of scan(l)) if (!lineAllowed(policy, f, l, r) && !fileRuleAllowed(policy, f, r)) out.push(`${r}@${f}:${i + 1}`);
      });
    }
  })('');
  return out;
}

// Every planted tree, one commit each, laid over the clean tree in turn, and a last commit back to the clean tree:
// each planted file lives only in history, so the history scan reads every one of their blobs.
// Returns the gate's findings as "rule file:line", each commit id replaced by its subject (the planted tree's name).
export function fixtureHistory() {
  const trees = [];
  for (const n of leaks()) trees.push([`fixtures/leaks/${n}`, path.join(leakDir(n), 'tree'), path.join(leakDir(n), 'identity.json')]);
  for (const [set, base] of [['fixtures-a2', A2], ['fixtures-j2b', J2B]]) for (const kind of ['pass', 'plant']) {
    if (!fs.existsSync(path.join(base, kind))) continue;
    for (const n of fs.readdirSync(path.join(base, kind)).sort()) trees.push([`${set}/${kind}/${n}`, path.join(base, kind, n)]);
  }
  const dir = candidate([CLEAN]);
  const reset = () => { sh(dir, ['rm', '-r', '-q', '--cached', '.']); for (const e of fs.readdirSync(dir)) if (e !== '.git') fs.rmSync(path.join(dir, e), { recursive: true, force: true }); };
  for (const [name, tree, idf] of trees) {
    const id = idf && fs.existsSync(idf) ? JSON.parse(fs.readFileSync(idf, 'utf8')) : OK_ID;
    reset(); fs.cpSync(CLEAN, dir, { recursive: true }); fs.cpSync(tree, dir, { recursive: true });
    sh(dir, ['add', '-A', '-f'], id); sh(dir, ['commit', '-q', '-m', name], id);
  }
  reset(); fs.cpSync(CLEAN, dir, { recursive: true });
  sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', '-m', 'clean']);
  const names = new Map(sh(dir, ['log', '--all', '--format=%H %s']).trim().split('\n').map((l) => [l.slice(0, 8), l.split(' ')[1]]));
  return runGate(dir, gateOpts({ skipSelfCheck: true })).findings
    .map((x) => `${x.rule} ${x.file.replace(/^(history|commit):([0-9a-f]{8})/, (_, k, c) => `${k}:${names.get(c)}`)}:${x.line}`).sort();
}
