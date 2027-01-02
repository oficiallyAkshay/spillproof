// Push mode: screens what a push would publish, from the lines git gives a pre-push hook.
// `<local ref> <local sha> <remote ref> <remote sha>` for each ref. Only the commits the remote lacks are read:
// file text, file names, commit messages, authors, annotated tags, and files a later commit of the same push removes.
// A push stops only for private content and for old history. Folder layout, file size and packaging stay in the full scan.
// Fail closed: no readable word list, no gitleaks, or no answer about the remote's main stops the push, with one plain line.
// A result carries rule ids, file labels and line numbers; the hook prints only each rule with a count.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync, spawn } from 'node:child_process';
import { timed } from './timing.mjs';
import { findingsDir as defFindingsDir, limitMs, waitLeft, REMOTE_WAIT_MS } from './env.mjs';
import { nameRule, bytesRule, textRule, isNotePath } from './exports.mjs';
import { git, readBlobs } from './files.mjs';
import { readCommits, checkIdentities, readTagChain } from './identity.mjs';
import { makeTextScanner, loadPatterns } from './content.mjs';
import { diffAdded } from './diffscan.mjs';
import { historyDiff } from './gate.mjs';
import { runGitleaksRange, gitleaksFault, textFindingsAt, GITLEAKS } from './gitleaks.mjs';
import { readConfigured, privateToml } from './privaterules.mjs';
import { homeOf, settingsFile, ownerOf } from './where.mjs';
import { sourceInRepo } from './privatesources.mjs';
import { loadPolicy } from './policy.mjs';
import { settingsFault } from './settings.mjs';
import { ROOT } from './selfcheck.mjs';
import { OID } from './oid.mjs';
import { splitFindings, messageOf } from './packs.mjs';
import { loadRepoSettings } from './reposettings.mjs';
import { readArchive, isArchive, isOtherPacked } from './archive.mjs';
import { metadataTexts } from './images.mjs';

const ZERO = /^0+$/;
const SHA = OID;
const DEFAULT_OWN_ROOT_BRANCHES = ['badges', 'footfall'];
const CACHE_TIPS = 300;


const version = () => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version; } catch { return '0'; } };
const digestText = (t) => (t === undefined ? null : crypto.createHash('sha256').update(t).digest('hex'));
const digest = (file) => { try { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); } catch { return null; } };

// The settings file for a push, in the load order of settingsFile in where.mjs: --config, else SPILLPROOF_CONFIG,
// else <home>/config.json when it exists, where the home is SPILLPROOF_HOME, else ~/.spillproof.
// { opts, note } or { fault }. A named file that cannot be read is a fault.
// `env:<NAME>` names a variable that holds the settings and the files they name, as JSON: file name to text. They stay in memory:
// the variable is taken out of the environment at once, so no program that starts later gets it.
function loadEnvConfig(ref, env) {
  const name = ref.slice(4);
  const bad = (why) => ({ fault: `the settings variable ${name || '(no name)'} ${why}: fix it or set it again` });
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return { fault: 'the settings variable name after env: is not a valid name' };
  const raw = env[name];
  delete env[name]; delete process.env[name];
  if (raw === undefined || !raw.trim()) return bad('is missing or empty');
  let files;
  try { files = JSON.parse(raw); } catch { return bad('is not valid JSON'); }
  if (!files || typeof files !== 'object' || Array.isArray(files) || Object.values(files).some((v) => typeof v !== 'string')) return bad('must be one JSON object of file names and texts');
  if (typeof files['push.json'] !== 'string') return bad('has no push.json');
  let opts;
  try { opts = JSON.parse(files['push.json']); } catch { return bad('holds a push.json that is not valid JSON'); }
  const fault = settingsFault(opts, 'settings'); if (fault) return { fault };
  const held = (n) => files[path.basename(n)];
  if (typeof opts.patternFile === 'string') {
    if (held(opts.patternFile) === undefined) return bad('does not hold the pattern file its settings name');
    opts.patternText = held(opts.patternFile); delete opts.patternFile;
  }
  opts.listsEnv = name;
  return { opts };
}

export function loadPushConfig(flag, env = process.env) {
  const ref = flag || env.SPILLPROOF_CONFIG || '';
  if (ref.startsWith('env:')) return loadEnvConfig(ref, env);
  const { file, named } = settingsFile(flag, env);
  if (!file) return { opts: {}, note: 'no settings file: private patterns not checked' };
  let opts;
  try { opts = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { fault: named ? 'the settings file you named cannot be read: fix SPILLPROOF_CONFIG' : 'the settings file in the spillproof folder cannot be read: fix or remove it' }; }
  const bad = settingsFault(opts, 'settings'); if (bad) return { fault: bad };
  // Both files are named from the settings file's own folder: a push can start anywhere.
  for (const k of ['patternFile']) if (typeof opts[k] === 'string') opts[k] = path.resolve(path.dirname(file), opts[k]);
  return { opts };
}

// What a merge brings that no parent has. Git compares a merge with each parent, so a branch that takes in main shows all of main's new
// lines as added. Each parent is a commit the remote holds, or one this push or an earlier one reads by itself, so only a file or a line
// that is new against every parent is new here. A parent with no section has the merge's own files, so then nothing is new.
// Returns (file, text) => whether to read it; a commit that is no merge is read whole.
function mergeNews(sections, parents) {
  if (parents < 2) return () => true;
  if (sections.length < parents) return () => false;
  const sides = sections.map((sec) => {
    const files = new Set(sec.raw.filter(([meta]) => meta.split(' ')[4][0] !== 'D').map(([, file]) => file)); const lines = new Set();
    for (const e of diffAdded(sec.blocks.flatMap((b) => b.lines))) if (e.text !== undefined) lines.add(`${e.file}\0${e.text}`);
    return { files, lines };
  });
  return (file, text) => sides.every((s) => (text === undefined ? s.files.has(file) : s.lines.has(`${file}\0${text}`)));
}

// What the remote's main already holds. A line that is in the same file on main is public already, whatever commit brought it: a squash
// that main took, a cherry-pick, a rebase of a branch that main took in part. Only a file or a line main lacks is new.
function mainHolder(dir, main) {
  if (!main) return () => false;
  const lines = new Map(); let all; let names;
  // The paths main holds, listed once: a push of thousands of new files must not ask git about each one.
  const onMainTree = (file) => { if (names === undefined) { const r = git(dir, ['ls-tree', '-r', '-z', '--name-only', main]); names = r.status === 0 ? new Set(r.stdout.split('\0')) : null; } return names ? names.has(file) : null; };
  // The paths a commit holds, folders too, listed once: a common line such as `});` is in hundreds of files of main, so one git call for each of
  // them is thousands of calls. The scan reads commit by commit, so only the last list is kept. A submodule is not a file of the commit, so its
  // path counts as gone. A list that cannot be read is null, and then no line is public by it.
  let last = {};
  const pathsOf = (sha) => {
    if (last.sha !== sha) {
      const r = git(dir, ['ls-tree', '-r', '-t', '-z', '--full-tree', sha]);
      last = { sha, paths: r.error || r.status !== 0 ? null : new Set(r.stdout.split('\0').filter((l) => l && !l.startsWith('160000 ')).map((l) => l.slice(l.indexOf('\t') + 1))) };
    }
    return last.paths;
  };
  return (file, text, sha) => {
    if (text === undefined) { const t = onMainTree(file); return t === null ? git(dir, ['cat-file', '-e', `${main}:${file}`]).status === 0 : t; }
    if (!lines.has(file)) { if (onMainTree(file) === false) lines.set(file, null); else { const r = git(dir, ['show', `${main}:${file}`]); lines.set(file, r.status === 0 && r.stdout.length < 8 << 20 ? new Set(r.stdout.split('\n')) : null); } }
    if (lines.get(file)?.has(text)) return true;
    // A file moved or renamed carries its lines to another path: a line of a main file that this commit no longer has at that path is public.
    if (!sha) return false;
    if (all === undefined) {
      const r = git(dir, ['grep', '-I', '-z', '-n', '-e', '', main]); all = null;
      if (r.status === 0 && r.stdout.length < 64 << 20) {
        all = new Map(); const pre = `${main}:`;
        // Each hit is one line: main:path NUL line-number NUL text.
        for (const l of r.stdout.split('\n')) {
          const i = l.indexOf('\0'); const j = l.indexOf('\0', i + 1);
          if (i < 0 || j < 0 || !l.startsWith(pre)) continue;
          const txt = l.slice(j + 1); const set = all.get(txt) || new Set(); set.add(l.slice(pre.length, i)); all.set(txt, set);
        }
      }
    }
    const others = all?.get(text); const paths = others && pathsOf(sha);
    if (paths) for (const other of others) if (other !== file && !paths.has(other)) return true;
    return false;
  };
}

function parseLines(text) {
  const out = [];
  for (const l of String(text || '').split('\n')) {
    const f = l.trim().split(/\s+/);
    if (f.length < 4) continue;
    out.push({ lref: f[0], lsha: f[1], rref: f[2], rsha: f[3] });
  }
  return out;
}

// What the remote has: { empty } or { main } (the sha of its HEAD) or { fault }. Runs with the user's own git settings, so a remote that
// needs a sign-in answers; it never asks for a password on the terminal.
// A remote that takes the call and says nothing: git's own helper process outlives a kill of git and holds the pipe open, so the helper is also
// told to give up after the same wait (a speed floor), and the caller never waits on the pipe closing.
const lowSpeed = () => ['-c', 'http.lowSpeedLimit=1', '-c', `http.lowSpeedTime=${Math.max(1, Math.ceil(limitMs('SPILLPROOF_REMOTE_TIMEOUT_MS', REMOTE_WAIT_MS) / 1000))}`];
const remoteEnv = (env) => ({ ...env, GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: env.GIT_ASKPASS || 'true' });
// The same question started now without waiting: a promise of the raw answer { error, status, stdout }, never rejected. The caller gives it to
// runPush as opts.remoteAnswer, so the question and the read of the private list wait on the network together.
export function startAskRemote(dir, url, env = process.env) {
  return new Promise((resolve) => {
    let out = ''; let done = false;
    const t0 = Date.now();
    const end = (status, error) => { if (!done) { done = true; resolve({ error, status, stdout: out, ms: Date.now() - t0 }); } };
    try {
      const c = spawn('git', [...lowSpeed(), '-C', dir, 'ls-remote', '--symref', url], { env: remoteEnv(env), stdio: ['ignore', 'pipe', 'ignore'], timeout: limitMs('SPILLPROOF_REMOTE_TIMEOUT_MS', REMOTE_WAIT_MS), killSignal: 'SIGKILL' });
      c.stdout.on('data', (d) => { out += d; });
      c.on('error', (e) => end(null, e));
      c.on('exit', (code) => { end(code, code === null ? new Error('timeout') : undefined); c.stdout.destroy(); });
    } catch (e) { end(null, e); }
  });
}

function askRemote(dir, url, env, answer = null) {
  const r = answer || spawnSync('git', [...lowSpeed(), '-C', dir, 'ls-remote', '--symref', url], { env: remoteEnv(env), encoding: 'utf8', timeout: limitMs('SPILLPROOF_REMOTE_TIMEOUT_MS', REMOTE_WAIT_MS), killSignal: 'SIGKILL', maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) return { fault: 'the remote did not answer, so its main is unknown: check the network and your sign-in, then push again' };
  const rows = r.stdout.split('\n').filter(Boolean);
  if (!rows.length) return { empty: true };
  const sha = rows.map((l) => l.split('\t')).find(([a, ref]) => ref === 'HEAD' && SHA.test(a));
  if (!sha) return { fault: 'the remote does not name a main branch, so its first commit is unknown: set the remote default branch, then push again' };
  // Its branches and tags now. This clone's own record of the remote can be old, even from before the repository was made again.
  return { main: sha[0], holds: rows.map((l) => l.split('\t')).filter(([, ref]) => /^refs\/(heads|tags)\//.test(ref)).map(([a]) => a) };
}

function fetchMain(dir, url, env) {
  spawnSync('git', [...lowSpeed(), '-C', dir, 'fetch', '-q', '--no-tags', '--no-write-fetch-head', '--no-auto-maintenance', url, 'HEAD'], { env: { ...env, GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: env.GIT_ASKPASS || 'true' }, stdio: 'ignore', timeout: waitLeft(limitMs('SPILLPROOF_REMOTE_TIMEOUT_MS', REMOTE_WAIT_MS)), killSignal: 'SIGKILL' });
}

const hasCommit = (dir, sha) => git(dir, ['cat-file', '-e', `${sha}^{commit}`]).status === 0;
// Of some ids, the ones this clone holds as commits.
function localCommits(dir, shas) {
  const ids = [...new Set(shas.filter((s) => SHA.test(s) && !ZERO.test(s)))];
  if (!ids.length) return [];
  const r = git(dir, ['cat-file', '--batch-check=%(objectname) %(objecttype)'], { input: `${ids.join('\n')}\n` });
  if (r.error || r.status !== 0) return [];
  return r.stdout.split('\n').filter((l) => / commit$/.test(l)).map((l) => l.split(' ')[0]);
}

function cachePath(env) {
  const home = homeOf(env);
  return home && path.join(home, 'push-cache.json');
}
function readCache(env, key) {
  const f = cachePath(env); if (!f) return [];
  try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return j.key === key && Array.isArray(j.tips) ? j.tips.filter((s) => SHA.test(s)) : []; } catch { return []; }
}
function writeCache(env, key, old, add) {
  const f = cachePath(env); if (!f) return;
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
    const tips = [...new Set([...old, ...add])].slice(-CACHE_TIPS);
    const tmp = `${f}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ key, tips }), { mode: 0o600 });
    fs.renameSync(tmp, f);
  } catch { /* a cache that cannot be written only costs a second scan */ }
}

// runPush({ dir, lines, remote, url, opts, env }) -> { pass, faults: [line], findings: [{rule,file,line}], scanned, notes }
// The programs a push starts get no copy of the variable the settings came from.
const without = (env, name) => { if (!name || !(name in env)) return env; const e = { ...env }; delete e[name]; return e; };

export function runPush({ dir, lines, remote = '', url = '', opts = {}, env: envIn = process.env } = {}) {
  const env = without(envIn, opts.listsEnv);
  const notes = []; const findings = []; const faults = [];
  const started = Date.now();
  const parts = {}; // the time of each part in ms, for the activity record: numbers only
  const placesRead = new Set(); // the places this push read, for the activity record: file names, the messages, tags and branch names
  const refs = parseLines(lines).filter((e) => !ZERO.test(e.lsha));
  let faultClass = null; // the cause of a fault, from a fixed list, for the anonymous fault count
  const result = (extra = {}) => {
    // read: the rest of the run (reading commits, files and tags, and matching them), what no other part holds.
    parts.read = Math.max(0, Date.now() - started - (parts.list || 0) - (parts.remote || 0) - (parts.gitleaks || 0));
    return { pass: !faults.length && !findings.length, faults, findings, scanned: 0, notes, parts, ...(faultClass ? { faultClass } : {}), ...extra };
  };
  if (!refs.length) return result();
  const fail = (m, cause) => { faults.push(m); faultClass = cause; return result(); };

  // 1. What must work before anything is read.
  // CI mode (opts.ci = { base }): general rules only, no private list, the range is the pull request's or push's new commits.
  const ci = opts.ci || null;
  // The plain private list from the owner's command (SPILLPROOF_PRIVATE_LIST_COMMAND): gitleaks matches it, in memory. No answer stops the push.
  const command = ci ? '' : opts.privateListCommand || env.SPILLPROOF_PRIVATE_LIST_COMMAND || '';
  const sources = ci ? [] : opts.privateSources || [];
  const plain = timed(parts, 'list', () => readConfigured({ command, sources, lines: ci ? undefined : opts.privateLines }, env));
  for (const k of ['list', 'tries', 'retryMs', 'waits']) if (opts.listStats?.[k]) parts[k] = (parts[k] || 0) + opts.listStats[k];
  if (plain?.fault) return fail(plain.fault, 'private-list');
  const inside = sourceInRepo(sources, dir);
  if (inside) return fail(inside, 'private-list');
  const extraToml = plain ? privateToml(plain.lines, opts.owner || ownerOf(url)) : undefined;
  if (!ci && !plain) return fail('no private list is set, so the push cannot be screened for your private words: set privateListCommand or privateSources in the settings file, or SPILLPROOF_PRIVATE_LIST_COMMAND', 'private-list');
  const pat = loadPatterns(opts.patternFile, opts.patternText);
  if (pat.problems.length) return fail('the pattern file in your settings cannot be used: fix it, then push again', 'settings');
  const tool = gitleaksFault();
  if (tool) return fail(tool, 'gitleaks');
  let policy; try { policy = opts.policy !== undefined ? opts.policy : loadPolicy(opts.policyFile); } catch (e) { if (e.configFault) return fail(e.message, 'settings'); throw e; }
  const scan = makeTextScanner({ patterns: pat.patterns, contacts: { publicContacts: opts.publicContacts || [], fakeAllow: opts.fakeAllow || [] }, classes: { ticketTeams: opts.ticketTeams, privateRepoNames: opts.privateRepoNames } });
  const add = (rule, file, line = 0) => findings.push({ rule, file, line });
  const scanLine = (file, line, text) => { for (const r of scan(text, file)) add(r, file, line); };
  // A file name read as text: what it finds is the name itself, so the name is not printed (redactNames).
  const scanName = (file, text) => { for (const r of scan(text, file)) findings.push({ rule: r, file, line: 0, named: true }); };
  // The text of a picture's metadata and of every file inside an archive, as the files a push adds. `nameTexts` is filled by the caller's scope.
  let packedTexts = null;
  function readPacked(id, buf, depth) {
    if (!buf || !packedTexts) return;
    const lines = (label, text) => text.split('\n').forEach((l, i) => scanLine(label, i + 1, l));
    for (const m of metadataTexts(buf)) { lines(id, m); packedTexts.push([id, m]); }
    if (isOtherPacked(buf)) { add('history-unreadable', id); return; }
    if (!isArchive(buf)) return;
    const arc = readArchive(buf, depth);
    if (arc.unreadable) { add('history-unreadable', id); return; }
    for (const f of arc.files) {
      const label = `${id}!${f.name}`;
      scanName(label, f.name); packedTexts.push([label, f.name, true]);
      const byName = nameRule(f.name); if (byName) add(byName, label);
      const byBytes = bytesRule(f.data); if (byBytes) add(byBytes, label);
      if (isOtherPacked(f.data)) add('history-unreadable', label);
      for (const m of metadataTexts(f.data)) { lines(label, m); packedTexts.push([label, m]); }
      if (!f.data.includes(0)) { const text = f.data.toString('utf8'); lines(label, text); packedTexts.push([label, text]); const r = textRule(text, label); if (r) add(r, label); }
    }
  }

  // 2. The remote's main, and its first commits.
  // A repository with no remote at all (about to go public) has no main to compare: its whole history is read as a first push.
  const noRemote = !ci && !url && !remote;
  const remoteInfo = ci ? (ci.base ? { main: ci.base } : { empty: true }) : noRemote ? { empty: true } : timed(parts, 'remote', () => askRemote(dir, url || remote, env, opts.remoteAnswer || null));
  if (opts.remoteAnswer?.ms) parts.remote = (parts.remote || 0) + opts.remoteAnswer.ms;
  if (opts.remoteAnswer?.error?.message === 'timeout' || opts.remoteAnswer?.status === 124) parts.waits = (parts.waits || 0) + 1;
  if (remoteInfo.fault) return fail(remoteInfo.fault, 'remote');
  let mainRoots = null;
  if (remoteInfo.main) {
    // Main moved on the remote since the last fetch: read its commits now, into no branch, so the push need not stop for it.
    if (!hasCommit(dir, remoteInfo.main)) timed(parts, 'remote', () => fetchMain(dir, url || remote, env));
    if (!hasCommit(dir, remoteInfo.main) && ci) return fail('the base commit of this change is not in the clone: fetch the whole history (in actions/checkout set fetch-depth: 0), then run again', 'remote');
    if (!hasCommit(dir, remoteInfo.main)) return fail(`the remote's main cannot be fetched, so its first commit cannot be read: run git fetch ${/^[\w.-]+$/.test(remote) ? remote : ''} and push again`, 'remote');
    const roots = git(dir, ['rev-list', '--max-parents=0', remoteInfo.main]);
    if (roots.status !== 0) return fail('the first commit of the remote main cannot be read: fetch again, then push again', 'remote');
    mainRoots = new Set(roots.stdout.split('\n').filter(Boolean));
  } else notes.push(noRemote ? 'no remote: the whole history is read as a first commit' : 'the remote is empty: no first commit to compare');

  // 3. The commits the remote lacks: reachable from a pushed tip, not from anything the remote is known to hold.
  const held = localCommits(dir, [...(remoteInfo.main ? [remoteInfo.main] : []), ...(remoteInfo.holds || []), ...refs.map((e) => e.rsha)]);
  const remoteExcl = ['--not', ...held];
  // Every input that changes what a scan finds is in the key, so a stricter setting screens again what an older one passed.
  let packsOff = []; try { packsOff = [...loadRepoSettings(dir, true).packsOff].sort(); } catch { /* no settings */ }
  const toolStat = (() => { try { const st = fs.statSync(GITLEAKS); return [st.size, st.mtimeMs]; } catch { return null; } })();
  const cacheKey = crypto.createHash('sha256').update(JSON.stringify([version(), digestText(extraToml), digest(opts.patternFile || ''), digestText(opts.patternText), digest(opts.policyFile || path.join(ROOT, 'policy.json')), digest(path.join(ROOT, 'rules', 'public.toml')), opts.allowedNames || [], opts.allowedEmails || [],
    opts.publicContacts || [], opts.fakeAllow || [], opts.ticketTeams || null, opts.privateRepoNames || null, packsOff, url || remote, toolStat])).digest('hex');
  const cachedAll = ci ? [] : readCache(env, cacheKey);
  const cached = localCommits(dir, cachedAll);
  const tips = [];
  for (const e of refs) {
    const peel = git(dir, ['rev-parse', '--verify', '-q', `${e.lsha}^{commit}`]);
    if (peel.status !== 0) { findings.push({ rule: 'history-unreadable', file: 'push', line: 0 }); continue; }
    tips.push({ ...e, tip: peel.stdout.trim() });
  }
  const onMain = mainHolder(dir, remoteInfo.main);
  const own = new Set(opts.ownRootBranches || DEFAULT_OWN_ROOT_BRANCHES);
  for (const t of tips) {
    const fresh = git(dir, ['rev-list', '-n', '1', t.tip, ...remoteExcl]);
    if (fresh.status !== 0) { findings.push({ rule: 'history-unreadable', file: 'push', line: 0 }); continue; }
    if (!fresh.stdout.trim() || !mainRoots) continue;
    // A shallow clone ends its history at a cut: the first commit of this branch cannot be told from it.
    if (git(dir, ['rev-parse', '--is-shallow-repository']).stdout.trim() === 'true') return fail('this clone is shallow, so the first commit of the branch cannot be read: run git fetch --unshallow, then push again', 'remote');
    // The branch it becomes on the remote decides, not its local name: `git push origin badges:main` is a push to main.
    const short = t.rref.startsWith('refs/heads/') ? t.rref.slice(11) : null;
    if (short && own.has(short)) continue;
    const r = git(dir, ['rev-list', '--max-parents=0', t.tip]);
    if (r.status !== 0) { findings.push({ rule: 'history-unreadable', file: 'push', line: 0 }); continue; }
    for (const root of r.stdout.split('\n').filter(Boolean)) if (!mainRoots.has(root)) { add('old-history', `ref:${t.lref}`, 0); break; }
  }
  const revs = [...new Set(tips.map((t) => t.tip))];
  const range = [...revs, ...remoteExcl, ...cached];
  const scanned = revs.length ? git(dir, ['rev-list', '--parents', ...range]) : { status: 0, stdout: '' };
  if (scanned.status !== 0) { findings.push({ rule: 'history-unreadable', file: 'push', line: 0 }); return finish(); }
  const rows = scanned.stdout.split('\n').filter(Boolean).map((l) => l.split(' '));
  const shas = rows.map((r) => r[0]); const parents = new Map(rows.map((r) => [r[0], r.length - 1]));
  const out = { scanned: shas.length };
  if (shas.length) placesRead.add('commit-message');
  for (const t of tips) { placesRead.add(`branch:${t.rref}`); scanLine(`branch:${t.rref}`, 0, t.rref); }

  // Annotated tags that are pushed.
  const tagObjs = [];
  for (const e of refs) {
    if (git(dir, ['cat-file', '-t', e.lsha]).stdout.trim() === 'tag') readTagChain(dir, e.lsha, new Set(), tagObjs);
  }
  if (tagObjs.length) placesRead.add('tag');
  for (const t of tagObjs) {
    if (t.unreadable) add('history-unreadable', `tag:${String(t.oid).slice(0, 8)}`);
    else t.message.split('\n').forEach((l, i) => scanLine(`tag:${t.oid.slice(0, 8)}`, i + 1, l));
  }

  // A name the remote does not hold yet is read even when its commit is known: a new branch or tag can carry a private word by itself.
  const newName = refs.some((e) => ZERO.test(e.rsha));
  // Every text gitleaks reads as plain text (messages, names, lines of merges) goes in one batch and one gitleaks start:
  // each start costs a fixed time, and a push used to pay it up to three times. [label, text, kind]: kind tells the findings apart.
  const batch = [];
  const flushTexts = () => {
    if (!batch.length) return null;
    const one = batch.splice(0);
    const tf = timed(parts, 'gitleaks', () => timed(parts, 'texts', () => textFindingsAt(one.map(([l, t]) => [l, t]), env, extraToml)));
    parts.starts = (parts.starts || 0) + 1;
    if (tf.fault) return fail(tf.fault, 'gitleaks');
    findings.push(...tf.findings.map(({ at, ...f }) => (one[at][2] === 'names' && f.file.startsWith('history:') ? { ...f, named: true } : f)));
    return null;
  };
  if (shas.length || tagObjs.length || newName) {
    const commits = shas.length ? readCommits(dir, range) : [];
    const id = checkIdentities(dir, { names: opts.allowedNames, emails: opts.allowedEmails, commits: commits || [], tags: tagObjs });
    findings.push(...id.findings);
    if (!commits) add('history-unreadable', 'history-log');
    for (const { sha, body } of commits || []) body.split('\n').forEach((l, i) => scanLine(`commit:${sha.slice(0, 8)}`, i + 1, l));
    // The names and addresses of the author and the committer are text too: a private word or an address in them is read as text.
    const people = (commits || []).flatMap(({ sha, an, ae, cn, ce }) => [[`commit:${sha.slice(0, 8)}:author`, `${an}\n${ae}`], [`commit:${sha.slice(0, 8)}:committer`, `${cn}\n${ce}`]]);
    for (const [label, text] of people) text.split('\n').forEach((l, i) => scanLine(label, i + 1, l));
    if (people.length) placesRead.add('author');
    // gitleaks does not read commit messages: the public rules and the private list meet them, and the branch names, as plain text.
    {
      const texts = [...(commits || []).map(({ sha, body }) => [`commit:${sha.slice(0, 8)}`, body]), ...tips.map((t) => [`branch:${t.rref}`, t.rref]), ...tagObjs.filter((t) => !t.unreadable).map((t) => [`tag:${t.oid.slice(0, 8)}`, t.message]), ...people];
      batch.push(...texts.map(([l, t]) => [l, t, 'plain']));
    }
    if (shas.length) {
      const diffs = historyDiff(dir, shas); const blobs = []; const nameTexts = []; packedTexts = nameTexts;
      const msgOf = new Map((commits || []).map((c) => [c.sha, c.body]));
      const readable = (text) => scan(text).length === 0;
      if (!diffs) add('history-unreadable', 'history-diff');
      else for (const sha of shas) {
        const label = sha.slice(0, 8);
        const sections = diffs.get(sha) || []; const byParents = mergeNews(sections, parents.get(sha) ?? 0); const isNew = (file, text) => byParents(file, text) && !onMain(file, text, sha);
        for (const sec of sections) {
          const seen = new Set();
          for (const [meta, file] of sec.raw) {
            if (meta.split(' ')[4][0] === 'D' || seen.has(file) || !isNew(file)) continue;
            seen.add(file); placesRead.add(file);
            scanName(`history:${label}:${file}`, file); nameTexts.push([`history:${label}:${file}`, file, true]);
            const byName = nameRule(file); if (byName) add(byName, `history:${label}:${file}`);
          }
          const texts = new Map(); const binary = []; const addedBy = new Map();
          for (const b of sec.blocks) if (b.lines.some((l) => l.startsWith('Binary files '))) binary.push(b.file);
          for (const [meta, file] of sec.raw) if (meta.split(' ')[4][0] !== 'D' && binary.includes(file) && isNew(file)) blobs.push([`history:${label}:${file}`, meta.split(' ')[3]]);
          for (const e of diffAdded(sec.blocks.flatMap((b) => b.lines))) {
            if (e.text === undefined || !isNew(e.file, e.text)) continue;
            if (!addedBy.has(e.file)) addedBy.set(e.file, []);
            addedBy.get(e.file).push(e.text);
            const f = `history:${label}:${e.file}`;
            scanLine(f, e.line, e.text);
            texts.set(e.file, `${texts.get(e.file) || ''}${e.text}\n`);
          }
          for (const [file, text] of texts) { const r = textRule(text, file); if (r) add(r, `history:${label}:${file}`); }
          // gitleaks reads no merge, so what a merge itself adds meets its rules and the private list as plain text.
          if (parents.get(sha) > 1) for (const [file, text] of texts) nameTexts.push([`history:${label}:${file}`, text]);
        }
      }
      // A binary file a push adds is read for the first bytes of a database, the text of a picture's metadata, and every file of an archive.
      const bin = readBlobs(dir, [...new Set(blobs.map((x) => x[1]))]);
      for (const [id, oid] of blobs) { const r = bytesRule(bin.get(oid)); if (r) add(r, id); readPacked(id, bin.get(oid), 0); }
      // gitleaks does not read file names either: the private list meets them, and the lines of a merge, as plain text.
      // A text that is a file name marks its findings as named; the lines of a merge and a picture's metadata keep their file.
      for (const names of [true, false]) {
        const part = nameTexts.filter((x) => Boolean(x[2]) === names);
        if (!part.length) continue;
        batch.push(...part.map(([l, t]) => [l, t, names ? 'names' : 'lines']));
      }
      // Secrets: gitleaks over the same commits.
      const runId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomBytes(3).toString('hex')}`;
      const outDir = opts.findingsDir || defFindingsDir(env);
      fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
      try { fs.chmodSync(outDir, 0o700); } catch { /* not ours */ }
      const bad = flushTexts(); if (bad) return bad;
      parts.commits = shas.length; parts.starts = (parts.starts || 0) + 1;
      const gl = timed(parts, 'gitleaks', () => timed(parts, 'scan', () => runGitleaksRange({ dir, logOpts: range.join(' '), findingsDir: outDir, runId, extraToml, rules: ci ? ci.rules || undefined : undefined })));
      if (gl.fault) return fail(gl.fault, 'gitleaks');
      // gitleaks reads each patch whole: a find on a line the same file on main already holds is not new.
      const full = new Map(shas.map((x) => [x.slice(0, 8), x])); const blobText = new Map();
      const heldFind = (f) => {
        const m = /^history:([0-9a-f]{8}):(.+)$/.exec(f.file); const sha = m && full.get(m[1]);
        if (!sha || !f.line) return false;
        const k = `${sha}:${m[2]}`;
        if (!blobText.has(k)) { const r = git(dir, ['show', k]); blobText.set(k, r.status === 0 ? r.stdout.split('\n') : null); }
        const text = blobText.get(k)?.[f.line - 1];
        return text !== undefined && onMain(m[2], text, sha);
      };
      findings.push(...gl.findings.filter((f) => !heldFind(f)));
      out.runId = runId; out.outDir = outDir; out.gitleaksReports = gl.raw;
    }
  }
  { const bad = flushTexts(); if (bad) return bad; }
  return finish(out);

  function finish(extra = {}) {
    const seen = new Set(); const dedup = [];
    for (const f of findings) { const k = `${f.rule}\0${f.file}\0${f.line}`; if (!seen.has(k)) { seen.add(k); dedup.push(f); } else if (f.named) { const d = dedup.find((g) => `${g.rule}\0${g.file}\0${g.line}` === k); d.named = true; } }
    dedup.splice(0, dedup.length, ...redactNames(dedup).filter((f, i, a) => a.findIndex((g) => g.rule === f.rule && g.file === f.file && g.line === f.line) === i));
    dedup.sort((a, b) => a.rule.localeCompare(b.rule) || a.file.localeCompare(b.file) || a.line - b.line);
    // A doubtful rule warns and lets the push pass; a pack the repository turned off is not read.
    let off = new Set(); try { if (!ci || ci.base) off = loadRepoSettings(dir, true, ci ? ci.base : 'HEAD').packsOff; } catch { /* no settings */ }
    const { stop, warn } = splitFindings(dedup, off);
    findings.length = 0; findings.push(...stop);
    const res = { ...result(), ...extra, warnings: warn, places: [...placesRead] };
    if (findings.length) {
      // The full record (files and lines) stays in a private file; output carries rule and count only.
      try {
        const dirOut = opts.findingsDir || defFindingsDir(env);
        fs.mkdirSync(dirOut, { recursive: true, mode: 0o700 });
        const rec = path.join(dirOut, `${extra.runId || `push-${Date.now()}`}-push.json`);
        fs.writeFileSync(rec, JSON.stringify({ findings }, null, 2), { mode: 0o600 });
        res.record = rec;
      } catch { /* the counts still print */ }
    } else if (!faults.length && !ci) writeCache(env, cacheKey, cachedAll, tips.map((t) => t.tip));
    return res;
  }
}

// Human lines for a result: one for each fault, one for each rule with its count. No file name, no text.
const STRUCTURAL = new Set(['old-history', 'history-unreadable']);
// The findings as the person may read them. A file name, a branch name that is itself what was found (a private word in a name) is
// named by its kind only: `history:<sha8>:(file name)`, `branch:(name)`. A rule about a name as such (a database name) keeps it.
export function redactNames(findings) {
  const hidden = new Set();
  const fileOf = (f) => /^(history:[0-9a-f]{8}):(.*)$/s.exec(f.file);
  for (const f of findings) { const m = fileOf(f); if (m && f.named && !STRUCTURAL.has(f.rule) && nameRule(m[2]) !== f.rule) hidden.add(f.file); }
  return findings.map((f) => {
    const m = fileOf(f);
    if (m && (hidden.has(f.file) || f.named)) return { rule: f.rule, file: `${m[1]}:(file name)`, line: f.named ? 0 : f.line };
    if (f.file.startsWith('branch:') && !STRUCTURAL.has(f.rule)) return { rule: f.rule, file: 'branch:(name)', line: 0 };
    return f;
  });
}
const SHOWN = 200;
// Human lines for a result: one for each fault, one for each rule with its count, then the rule, file and line of each finding.
// Never the found text. (A name that is itself the finding is not printed: redactNames.)
export function pushReport(res) {
  const lines = res.faults.map((f) => `refused: ${f}`);
  const count = new Map();
  for (const f of res.findings) count.set(f.rule, (count.get(f.rule) || 0) + 1);
  const said = new Map((res.findings || []).filter((f) => messageOf(f.rule)).map((f) => [f.rule, messageOf(f.rule)]));
  for (const [rule, n] of [...count].sort()) lines.push(`refused: ${rule} x${n}${said.has(rule) ? ` - ${said.get(rule)}` : ''}`);
  const where = [...res.findings].sort((a, b) => a.rule.localeCompare(b.rule) || a.file.localeCompare(b.file) || a.line - b.line);
  for (const f of where.slice(0, SHOWN)) lines.push(`  at ${f.rule} ${f.file}${f.line ? `:${f.line}` : ''}`);
  if (where.length > SHOWN) lines.push(`  and ${where.length - SHOWN} more: all of them are in the private findings record on this machine`);
  const wcount = new Map(); const wsaid = new Map();
  for (const f of res.warnings || []) { wcount.set(f.rule, (wcount.get(f.rule) || 0) + 1); wsaid.set(f.rule, messageOf(f.rule)); }
  for (const [rule, n] of [...wcount].sort()) lines.push(`warning: ${rule} x${n} - ${wsaid.get(rule)}`);
  if (res.record) lines.push('the full record of each finding is in the private findings record on this machine');
  if (!lines.some((l) => !l.startsWith('warning:'))) lines.push(res.scanned ? `${res.scanned} new commit${res.scanned === 1 ? '' : 's'} scanned, clean` : 'nothing new to scan');
  return lines;
}
