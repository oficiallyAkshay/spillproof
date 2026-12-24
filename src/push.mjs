// Push mode: screens what a push would publish, from the lines git gives a pre-push hook.
// `<local ref> <local sha> <remote ref> <remote sha>` for each ref. Only the commits the remote lacks are read:
// file text, file names, commit messages, authors, annotated tags, and files a later commit of the same push removes.
// A push stops only for private content and for old history. Folder layout, file size and packaging stay in the full scan.
// Fail closed: no readable word list, no gitleaks, or no answer about the remote's main stops the push, with one plain line.
// A result carries rule ids, file labels and line numbers; the hook prints only each rule with a count.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { findingsDir as defFindingsDir, baseDir } from './env.mjs';
import { nameRule, bytesRule, textRule, isNotePath } from './exports.mjs';
import { git, readBlobs } from './files.mjs';
import { readCommits, checkIdentities, readTagChain } from './identity.mjs';
import { openPrivateList, privateListSource } from './wordlist.mjs';
import { makeTextScanner, loadPatterns } from './content.mjs';
import { diffAdded } from './diffscan.mjs';
import { historyDiff } from './gate.mjs';
import { runGitleaksRange, gitleaksFault, textFindings } from './gitleaks.mjs';
import { readPrivateList, privateToml } from './privaterules.mjs';
import { loadPolicy, lineAllowed, fileRuleAllowed } from './policy.mjs';
import { settingsFault } from './settings.mjs';
import { ROOT } from './selfcheck.mjs';
import { commitItems, readItems, askOwner, repoName, READ_WAIT_MS } from './reading.mjs';

const ZERO = /^0+$/;
const SHA = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
export const DEFAULT_OWN_ROOT_BRANCHES = ['badges', 'footfall'];
const CACHE_TIPS = 300;
const MAX_LIST_AGE_HOURS = 48;

export { isNotePath };

const version = () => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version; } catch { return '0'; } };
const digestText = (t) => (t === undefined ? null : crypto.createHash('sha256').update(t).digest('hex'));
const digest = (file) => { try { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); } catch { return null; } };

// The settings file for a push: --config, else SPILLPROOF_CONFIG, else <SPILLPROOF_HOME>/config.json, else ~/.spillproof/config.json when it exists.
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
  let listText = files['wordlist.hashes'];
  if (typeof opts.wordlistSettings === 'string') {
    let b; try { b = JSON.parse(held(opts.wordlistSettings)); } catch { return bad('does not hold a usable build.json'); }
    if (b && typeof b.out === 'string' && held(b.out) !== undefined) listText = held(b.out);
    delete opts.wordlistSettings;
  }
  if (listText !== undefined) opts.wordlistText = listText;
  opts.listsEnv = name;
  return { opts };
}

export function loadPushConfig(flag, env = process.env) {
  const ref = flag || env.SPILLPROOF_CONFIG || '';
  if (ref.startsWith('env:')) return loadEnvConfig(ref, env);
  let file = flag || env.SPILLPROOF_CONFIG || null; const named = Boolean(file);
  if (!file) {
    const home = baseDir(env) || (env.HOME ? path.join(env.HOME, '.spillproof') : null);
    const cand = home && path.join(home, 'config.json');
    if (cand && fs.existsSync(cand)) file = cand;
  }
  if (!file) return { opts: {}, note: 'no settings file: private patterns not checked' };
  let opts;
  try { opts = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { fault: named ? 'the settings file you named cannot be read: fix SPILLPROOF_CONFIG' : 'the settings file in the spillproof folder cannot be read: fix or remove it' }; }
  const bad = settingsFault(opts, 'settings'); if (bad) return { fault: bad };
  // Both files are named from the settings file's own folder: a push can start anywhere.
  for (const k of ['wordlistSettings', 'patternFile', 'titleList']) if (typeof opts[k] === 'string') opts[k] = path.resolve(path.dirname(file), opts[k]);
  return { opts };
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
function askRemote(dir, url, env) {
  const r = spawnSync('git', ['-C', dir, 'ls-remote', '--symref', url], { env: { ...env, GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: env.GIT_ASKPASS || 'true' }, encoding: 'utf8', timeout: 30000, maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) return { fault: 'the remote did not answer, so its main is unknown: check the network and your sign-in, then push again' };
  const rows = r.stdout.split('\n').filter(Boolean);
  if (!rows.length) return { empty: true };
  const sha = rows.map((l) => l.split('\t')).find(([a, ref]) => ref === 'HEAD' && SHA.test(a));
  if (!sha) return { fault: 'the remote does not name a main branch, so its first commit is unknown: set the remote default branch, then push again' };
  // Its branches and tags now. This clone's own record of the remote can be old, even from before the repository was made again.
  return { main: sha[0], holds: rows.map((l) => l.split('\t')).filter(([, ref]) => /^refs\/(heads|tags)\//.test(ref)).map(([a]) => a) };
}

function fetchMain(dir, url, env) {
  spawnSync('git', ['-C', dir, 'fetch', '-q', '--no-tags', '--no-write-fetch-head', '--no-auto-maintenance', url, 'HEAD'], { env: { ...env, GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: env.GIT_ASKPASS || 'true' }, stdio: 'ignore', timeout: 120000 });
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
  const home = baseDir(env) || (env.HOME ? path.join(env.HOME, '.spillproof') : null);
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
const openList = (opts, env) => (opts.wordlistText !== undefined ? openPrivateList({ text: opts.wordlistText }) : openPrivateList(opts.wordlist ? { file: opts.wordlist } : privateListSource(opts.wordlistSettings, env)));

export function runPush({ dir, lines, remote = '', url = '', opts = {}, env: envIn = process.env } = {}) {
  const env = without(envIn, opts.listsEnv);
  const notes = []; const findings = []; const faults = [];
  const refs = parseLines(lines).filter((e) => !ZERO.test(e.lsha));
  const result = (extra = {}) => ({ pass: !faults.length && !findings.length, faults, findings, scanned: 0, notes, ...extra });
  if (!refs.length) return result();
  const fail = (m) => { faults.push(m); return result(); };

  // 1. What must work before anything is read.
  // CI mode (opts.ci = { base }): general rules only, no private list, the range is the pull request's or push's new commits.
  const ci = opts.ci || null;
  // The plain private list from the owner's command (SPILLPROOF_PRIVATE_LIST_COMMAND): gitleaks matches it, in memory. No answer stops the push.
  const command = ci ? '' : opts.privateListCommand || env.SPILLPROOF_PRIVATE_LIST_COMMAND || '';
  const plain = command ? readPrivateList(command, env) : null;
  if (plain?.fault) return fail(plain.fault);
  const extraToml = plain ? privateToml(plain.lines) : undefined;
  const list = ci || plain ? { list: null } : openList(opts, env);
  if (!ci && !plain && !list.list) return fail(`${list.why}: set SPILLPROOF_WORDLIST to the list file (or build one with spillproof-wordlist)`);
  // The list must be fresh: a list built more than two days ago stops the push, and the refusal says how to rebuild it.
  const inMemory = opts.wordlistText !== undefined;
  const listFile = ci || plain || inMemory ? '' : opts.wordlist || privateListSource(opts.wordlistSettings, env).file;
  if (!ci && !plain && !inMemory) {
    const ageHours = (Date.now() - fs.statSync(listFile).mtimeMs) / 3600000;
    if (ageHours > (opts.maxListAgeHours ?? MAX_LIST_AGE_HOURS)) return fail('the private word list is more than 2 days old: rebuild it with spillproof-wordlist (name your private clones, or pass your list settings file), then push again');
  }
  const pat = loadPatterns(opts.patternFile, opts.patternText);
  if (pat.problems.length) return fail('the pattern file in your settings cannot be used: fix it, then push again');
  const tool = gitleaksFault();
  if (tool) return fail(tool);
  const policy = opts.policy !== undefined ? opts.policy : loadPolicy(opts.policyFile);
  const scan = makeTextScanner({ lists: list.list ? [list.list] : [], patterns: pat.patterns, allowedUsers: opts.allowedPathUsers || [], policy, contacts: { publicContacts: opts.publicContacts || [], fakeAllow: opts.fakeAllow || [] }, classes: { ticketTeams: opts.ticketTeams, titleList: opts.titleList, privateRepoNames: opts.privateRepoNames } });
  if (scan.problems.length) return fail('the title list in your settings cannot be used: fix it, then push again');
  const add = (rule, file, line = 0) => findings.push({ rule, file, line });
  const scanLine = (file, line, text) => { for (const r of scan(text, file)) if (!lineAllowed(policy, file, text, r) && !fileRuleAllowed(policy, file, r)) add(r, file, line); };

  // 2. The remote's main, and its first commits.
  // A repository with no remote at all (about to go public) has no main to compare: its whole history is read as a first push.
  const noRemote = !ci && !url && !remote;
  const remoteInfo = ci ? (ci.base ? { main: ci.base } : { empty: true }) : noRemote ? { empty: true } : askRemote(dir, url || remote, env);
  if (remoteInfo.fault) return fail(remoteInfo.fault);
  let mainRoots = null;
  if (remoteInfo.main) {
    // Main moved on the remote since the last fetch: read its commits now, into no branch, so the push need not stop for it.
    if (!hasCommit(dir, remoteInfo.main)) fetchMain(dir, url || remote, env);
    if (!hasCommit(dir, remoteInfo.main)) return fail(`the remote's main cannot be fetched, so its first commit cannot be read: run git fetch ${/^[\w.-]+$/.test(remote) ? remote : ''} and push again`);
    const roots = git(dir, ['rev-list', '--max-parents=0', remoteInfo.main]);
    if (roots.status !== 0) return fail('the first commit of the remote main cannot be read: fetch again, then push again');
    mainRoots = new Set(roots.stdout.split('\n').filter(Boolean));
  } else notes.push(noRemote ? 'no remote: the whole history is read as a first commit' : 'the remote is empty: no first commit to compare');

  // 3. The commits the remote lacks: reachable from a pushed tip, not from anything the remote is known to hold.
  const held = localCommits(dir, [...(remoteInfo.main ? [remoteInfo.main] : []), ...(remoteInfo.holds || []), ...refs.map((e) => e.rsha)]);
  const remoteExcl = ['--not', ...held];
  const wordFile = listFile;
  const cacheKey = crypto.createHash('sha256').update(JSON.stringify([version(), digest(wordFile || ''), digestText(opts.wordlistText), digestText(extraToml), digest(opts.patternFile || ''), digestText(opts.patternText), digest(opts.policyFile || path.join(ROOT, 'policy.json')), opts.allowedNames || [], opts.allowedEmails || [], opts.readCommand || null])).digest('hex');
  const cachedAll = ci ? [] : readCache(env, cacheKey);
  const cached = localCommits(dir, cachedAll);
  const tips = [];
  for (const e of refs) {
    const peel = git(dir, ['rev-parse', '--verify', '-q', `${e.lsha}^{commit}`]);
    if (peel.status !== 0) { findings.push({ rule: 'history-unreadable', file: 'push', line: 0 }); continue; }
    tips.push({ ...e, tip: peel.stdout.trim() });
  }
  const own = new Set(opts.ownRootBranches || DEFAULT_OWN_ROOT_BRANCHES);
  for (const t of tips) {
    const fresh = git(dir, ['rev-list', '-n', '1', t.tip, ...remoteExcl]);
    if (fresh.status !== 0) { findings.push({ rule: 'history-unreadable', file: 'push', line: 0 }); continue; }
    if (!fresh.stdout.trim() || !mainRoots) continue;
    // The branch it becomes on the remote decides, not its local name: `git push origin badges:main` is a push to main.
    const short = t.rref.startsWith('refs/heads/') ? t.rref.slice(11) : null;
    if (short && own.has(short)) continue;
    const r = git(dir, ['rev-list', '--max-parents=0', t.tip]);
    if (r.status !== 0) { findings.push({ rule: 'history-unreadable', file: 'push', line: 0 }); continue; }
    for (const root of r.stdout.split('\n').filter(Boolean)) if (!mainRoots.has(root)) { add('old-history', `ref:${t.lref}`, 0); break; }
  }
  const revs = [...new Set(tips.map((t) => t.tip))];
  const range = [...revs, ...remoteExcl, ...cached];
  const scanned = revs.length ? git(dir, ['rev-list', ...range]) : { status: 0, stdout: '' };
  if (scanned.status !== 0) { findings.push({ rule: 'history-unreadable', file: 'push', line: 0 }); return finish(); }
  const shas = scanned.stdout.split('\n').filter(Boolean);
  const out = { scanned: shas.length };
  const toRead = [];

  // Annotated tags that are pushed.
  const tagObjs = [];
  for (const e of refs) {
    if (git(dir, ['cat-file', '-t', e.lsha]).stdout.trim() === 'tag') readTagChain(dir, e.lsha, new Set(), tagObjs);
  }
  for (const t of tagObjs) {
    if (t.unreadable) add('history-unreadable', `tag:${String(t.oid).slice(0, 8)}`);
    else t.message.split('\n').forEach((l, i) => scanLine(`tag:${t.oid.slice(0, 8)}`, i + 1, l));
  }

  if (shas.length || tagObjs.length) {
    const commits = shas.length ? readCommits(dir, range) : [];
    const id = checkIdentities(dir, { names: opts.allowedNames, emails: opts.allowedEmails, commits: commits || [], tags: tagObjs });
    findings.push(...id.findings);
    if (!commits) add('history-unreadable', 'history-log');
    for (const { sha, body } of commits || []) body.split('\n').forEach((l, i) => scanLine(`commit:${sha.slice(0, 8)}`, i + 1, l));
    // gitleaks does not read commit messages: the private list and the key rules meet them, and the branch names, as plain text.
    if (extraToml) {
      const texts = [...(commits || []).map(({ sha, body }) => [`commit:${sha.slice(0, 8)}`, body]), ...tips.map((t) => [`branch:${t.rref}`, t.rref]), ...tagObjs.filter((t) => !t.unreadable).map((t) => [`tag:${t.oid.slice(0, 8)}`, t.message])];
      const tf = textFindings(texts, env, extraToml);
      if (tf.fault) return fail(tf.fault);
      findings.push(...tf.findings);
    }
    if (shas.length) {
      const diffs = historyDiff(dir, shas); const blobs = [];
      const msgOf = new Map((commits || []).map((c) => [c.sha, c.body]));
      const readable = (text) => scan(text).length === 0;
      if (!diffs) add('history-unreadable', 'history-diff');
      else for (const sha of shas) {
        const label = sha.slice(0, 8);
        for (const sec of diffs.get(sha) || []) {
          const seen = new Set();
          for (const [meta, file] of sec.raw) {
            if (meta.split(' ')[4][0] === 'D' || seen.has(file)) continue;
            seen.add(file);
            scanLine(`history:${label}:${file}`, 0, file);
            const byName = nameRule(file); if (byName) add(byName, `history:${label}:${file}`);
          }
          const texts = new Map(); const binary = []; const addedBy = new Map();
          for (const b of sec.blocks) if (b.lines.some((l) => l.startsWith('Binary files '))) binary.push(b.file);
          for (const [meta, file] of sec.raw) if (meta.split(' ')[4][0] !== 'D' && binary.includes(file)) blobs.push([`history:${label}:${file}`, meta.split(' ')[3]]);
          for (const e of diffAdded(sec.blocks.flatMap((b) => b.lines))) {
            if (e.text === undefined) continue;
            if (!addedBy.has(e.file)) addedBy.set(e.file, []);
            addedBy.get(e.file).push(e.text);
            const f = `history:${label}:${e.file}`;
            scanLine(f, e.line, e.text);
            texts.set(e.file, `${texts.get(e.file) || ''}${e.text}\n`);
          }
          for (const [file, text] of texts) { const r = textRule(text); if (r) add(r, `history:${label}:${file}`); }
          if (opts.readCommand?.length) toRead.push(...commitItems({ message: msgOf.get(sha), added: [...addedBy].map(([file, lines]) => ({ file, lines })), clean: readable }));
        }
      }
      // A binary file a push adds is read for the first bytes of a database.
      const bin = readBlobs(dir, [...new Set(blobs.map((x) => x[1]))]);
      for (const [id, oid] of blobs) { const r = bytesRule(bin.get(oid)); if (r) add(r, id); }
      // Secrets: gitleaks over the same commits.
      const runId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomBytes(3).toString('hex')}`;
      const outDir = opts.findingsDir || defFindingsDir(env);
      fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
      try { fs.chmodSync(outDir, 0o700); } catch { /* not ours */ }
      const gl = runGitleaksRange({ dir, logOpts: range.join(' '), findingsDir: outDir, runId, extraToml });
      if (gl.fault) return fail(gl.fault);
      findings.push(...gl.findings);
      out.runId = runId; out.outDir = outDir; out.gitleaksReports = gl.raw;
    }
  }
  // 4. The reading step, last: only text that every rule passed, and only when nothing else stops the push.
  if (opts.readCommand?.length && toRead.length && !findings.length) {
    const rd = readItems(toRead, { command: opts.readCommand, env });
    if (rd.faults.length) return fail(rd.faults[0]);
    out.holds = rd.held;
    for (const h of rd.held) add('read-hold', `read:${h.id}`);
    if (rd.held.length) askOwner(opts.askCommand, { repository: repoName(url || remote, dir), held: rd.held });
  }
  return finish(out);

  function finish(extra = {}) {
    const seen = new Set(); const dedup = [];
    for (const f of findings) { const k = `${f.rule}\0${f.file}\0${f.line}`; if (!seen.has(k)) { seen.add(k); dedup.push(f); } }
    dedup.sort((a, b) => a.rule.localeCompare(b.rule) || a.file.localeCompare(b.file) || a.line - b.line);
    findings.length = 0; findings.push(...dedup);
    const res = { ...result(), ...extra };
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
export function pushReport(res) {
  const lines = res.faults.map((f) => `refused: ${f}`);
  const count = new Map();
  for (const f of res.findings) count.set(f.rule, (count.get(f.rule) || 0) + 1);
  for (const [rule, n] of [...count].sort()) lines.push(`refused: ${rule} x${n}`);
  for (const kind of [...new Set((res.holds || []).map((h) => h.kind))].sort()) {
    const ids = res.holds.filter((h) => h.kind === kind).map((h) => h.id);
    lines.push(`held for your read: ${kind} x${ids.length} (id ${ids.join(', ')}); on your machine: spillproof --show-read <id>, then spillproof --approve-read <id> to let exactly that text pass`);
  }
  if (res.record) lines.push('the file and line of each finding are in the private findings record on this machine');
  if (!lines.length) lines.push(res.scanned ? `${res.scanned} new commit${res.scanned === 1 ? '' : 's'} scanned, clean` : 'nothing new to scan');
  return lines;
}

// The reading step at commit time (the post-commit hook): reads the new text of HEAD, so the answer is ready at the push.
// Same text rules and same items as a push; a line a rule refuses is never sent. Returns { read, held, faults }.
export function readHead({ dir, opts = {}, env: envIn = process.env } = {}) {
  const env = without(envIn, opts.listsEnv);
  const none = { read: 0, held: [], faults: [] };
  if (!opts.readCommand?.length) return none;
  const list = openPrivateList(opts.wordlist ? { file: opts.wordlist } : privateListSource(opts.wordlistSettings, env));
  const pat = loadPatterns(opts.patternFile, opts.patternText);
  if (!list.list || pat.problems.length) return none;
  const policy = opts.policy !== undefined ? opts.policy : loadPolicy(opts.policyFile);
  const scan = makeTextScanner({ lists: [list.list], patterns: pat.patterns, allowedUsers: opts.allowedPathUsers || [], policy });
  const head = git(dir, ['rev-parse', '--verify', '-q', 'HEAD^{commit}']);
  if (head.status !== 0) return none;
  const sha = head.stdout.trim();
  const commits = readCommits(dir, ['-1', sha]); const diffs = historyDiff(dir, [sha]);
  if (!commits || !diffs) return none;
  const items = [];
  for (const sec of diffs.get(sha) || []) {
    const addedBy = new Map();
    for (const e of diffAdded(sec.blocks.flatMap((b) => b.lines))) {
      if (e.text === undefined) continue;
      if (!addedBy.has(e.file)) addedBy.set(e.file, []);
      addedBy.get(e.file).push(e.text);
    }
    items.push(...commitItems({ message: commits[0]?.body, added: [...addedBy].map(([file, lines]) => ({ file, lines })), clean: (t) => scan(t).length === 0 }));
  }
  return readItems(items, { command: opts.readCommand, env, deadline: Date.now() + 5 * READ_WAIT_MS });
}
