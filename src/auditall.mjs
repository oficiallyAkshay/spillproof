// --audit-all: the same audit on many repositories, a few at a time, in this one process. Each audit is its own child process of
// this command, so reads really overlap. The report is one local file, written again after each repository. It holds a name, a
// state, counts and rule names, never found text. A stopped run (endedAt still null) goes on from the repositories not finished.
//   { at, endedAt, repositories: [{ name, state, finds, ms, at, reason, rules }] }
// States: waiting, checking, clean, leaking, not-read.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { homeOf } from './activity.mjs';

export const DEFAULT_AT_ONCE = 3;
const DONE = new Set(['clean', 'leaking', 'not-read']);
const clip = (s) => String(s || '').split('\n')[0].slice(0, 160);

export const reportPath = (env = process.env) => { const h = homeOf(env); return h ? path.join(h, 'report.json') : null; };

// The public repositories of an owner (the signed-in user when none is given). Forks and archived ones only when asked.
export function listRepositories({ owner, forks = false, archived = false, gh }) {
  const r = gh(['repo', 'list', ...(owner ? [owner] : []), '--visibility', 'public', '--limit', '1000', '--json', 'nameWithOwner,isFork,isArchived']);
  if (r.status !== 0) return { fault: `GitHub did not list the repositories: ${clip(r.stderr)}` };
  let items;
  try { items = JSON.parse(r.stdout); } catch { return { fault: 'GitHub gave a list that could not be read' }; }
  return { names: items.filter((i) => (forks || !i.isFork) && (archived || !i.isArchived)).map((i) => i.nameWithOwner) };
}

const writeReport = (file, rep) => {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(rep, null, 1), { mode: 0o600 });
  fs.renameSync(tmp, file);
};
const readReport = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

// The outcome of one audit as a report entry.
export function entryOf(res) {
  if (res.rateLimit) return null;
  if (res.fault) return { state: 'not-read', finds: 0, reason: clip(res.fault) };
  const finds = (res.findings || []).reduce((s, f) => s + (f.count || 1), 0);
  const rules = [...new Set((res.findings || []).map((f) => f.rule))].sort();
  // A part not read means not read in full: never clean, and never read-in-full either, but the finds so far stay counted.
  if (finds && res.unreadable?.length) return { state: 'not-read', finds, rules, reason: `${res.unreadable.length} part(s) not read: ${clip(res.unreadable[0].why)}` };
  if (finds) return { state: 'leaking', finds, rules };
  if (res.unreadable?.length) return { state: 'not-read', finds: 0, reason: clip(res.unreadable[0].why) };
  return { state: 'clean', finds: 0 };
}

// names: what to check. run(name) -> Promise of { findings, unreadable } | { fault } | { rateLimit: resetMs }.
// Returns { report, joined }.
export async function runAll({ names, run, atOnce = DEFAULT_AT_ONCE, file, say = () => {}, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), pid = process.pid, joinPoll = 1000 }) {
  const lock = `${file}.lock`;
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  // A second run at the same time joins the first: it starts nothing and shows its report until it ends.
  for (;;) {
    try { fs.writeFileSync(lock, String(pid), { flag: 'wx', mode: 0o600 }); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      const other = Number(fs.readFileSync(lock, 'utf8'));
      if (!other || !alive(other)) { try { fs.rmSync(lock, { force: true }); } catch { /* raced */ } continue; }
      say(`another report is running (process ${other}): joining it`);
      const shown = new Map();
      for (;;) {
        const rep = readReport(file);
        for (const r of rep?.repositories || []) if (shown.get(r.name) !== r.state) { shown.set(r.name, r.state); say(`${r.name}: ${r.state}`); }
        if (!alive(other) || rep?.endedAt) return { report: rep, joined: true };
        await sleep(joinPoll);
      }
    }
  }
  try {
    const old = readReport(file);
    const same = old && !old.endedAt && Array.isArray(old.repositories) && old.repositories.some((r) => names.includes(r.name));
    const kept = new Map(same ? old.repositories.filter((r) => DONE.has(r.state)).map((r) => [r.name, r]) : []);
    const rep = { at: same ? old.at : now(), endedAt: null, repositories: names.map((name) => kept.get(name) || { name, state: 'waiting', finds: 0, ms: 0, at: null, reason: null }) };
    const save = () => writeReport(file, rep);
    save();
    if (kept.size) say(`going on: ${kept.size} of ${names.length} were finished before`);
    const todo = rep.repositories.filter((r) => !DONE.has(r.state));
    let pauseUntil = 0;
    const worker = async () => {
      while (todo.length) {
        const r = todo.shift();
        while (now() < pauseUntil) await sleep(Math.min(pauseUntil - now(), 30000));
        r.state = 'checking'; r.at = now(); save(); say(`${r.name}: checking`);
        const t0 = now();
        let res;
        try { res = await run(r.name); } catch (e) { res = { fault: e.message }; }
        if (res.rateLimit) {
          // GitHub's limit: every worker waits for the reset, then this one goes again.
          pauseUntil = Math.max(pauseUntil, res.rateLimit);
          say(`GitHub's limit is reached: waiting until ${new Date(res.rateLimit).toISOString()}`);
          r.state = 'waiting'; save(); todo.unshift(r); continue;
        }
        Object.assign(r, entryOf(res), { ms: now() - t0 });
        if (!('reason' in r) || !r.reason) r.reason = null;
        save(); say(`${r.name}: ${r.state}${r.finds ? ` (${r.finds} find${r.finds === 1 ? '' : 's'})` : ''}${r.reason ? ` - ${r.reason}` : ''}`);
      }
    };
    await Promise.all(Array.from({ length: Math.max(1, Math.min(atOnce, names.length || 1)) }, worker));
    rep.endedAt = now(); save();
    return { report: rep, joined: false };
  } finally { try { fs.rmSync(lock, { force: true }); } catch { /* left */ } }
}

// The real one audit: this command again with --audit <name> --json, in its own process.
export function childRunner({ cli, args = [], env = process.env, gh = (a) => spawnSync('gh', a, { encoding: 'utf8' }), log = () => {} }) {
  return (name) => new Promise((resolve) => {
    const c = spawn(process.execPath, [cli, '--audit', name, '--json', ...args], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    c.stdout.on('data', (d) => { out += d; });
    c.stderr.on('data', (d) => { err += d; for (const l of String(d).split('\n')) if (/releases: /.test(l)) log(`${name}: ${l.replace(/^.*audit: /, '')}`); });
    c.on('error', (e) => resolve({ fault: `could not start: ${e.code || e.message}` }));
    c.on('close', () => {
      let j; try { j = JSON.parse(out); } catch { /* no answer */ }
      const limited = j && (j.unreadable || []).some((u) => /rate limit/i.test(String(u.why)));
      if ((j && Array.isArray(j.findings) && !limited) ) return resolve({ findings: j.findings, unreadable: j.unreadable || [] });
      if (limited || /rate limit/i.test(err)) {
        // Wait for the reset only when the limit is really spent; a short refusal (GitHub's secondary limit) waits a minute.
        const r = gh(['api', 'rate_limit', '--jq', '[.resources.core.remaining, .resources.core.reset] | join(" ")']);
        const [left, reset] = String(r.stdout).trim().split(' ').map(Number);
        const at = reset * 1000;
        return resolve({ rateLimit: left === 0 && Number.isFinite(at) && at > Date.now() ? at + 2000 : Date.now() + 60000 });
      }
      resolve({ fault: clip(err) || 'the audit ended without an answer' });
    });
  });
}

// Exit code: 0 when every repository was read (clean or leaking), 1 when any was not read. A wrong option exits 2 before this.
export const exitOf = (rep) => (rep.repositories.some((r) => r.state !== 'clean' && r.state !== 'leaking') ? 1 : 0);
