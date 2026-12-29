// The default place of the private list: the GitHub repository <owner>/<owner>-spillproof-config, private, owned by the
// user or organization that owns the repository being checked. Setup makes it; every check reads it.
//   words.txt       one word or pattern a line (a line that starts with re: is a pattern); lines that start with # are comments
//   exceptions.txt  one term, a tab, then its reason, a line (a `|` also parts them); a listed term is taken out of words.txt, and a reason is required
//   README.md       what goes where
// GitHub is reached only through the user's own `gh` program, never by this package. A public config repository is never read,
// and nothing here prints an entry of a list: output holds rules, counts and kinds only.
import os from 'node:os';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { limitMs, waitLeft, LIST_WAIT_MS } from './env.mjs';
const norm = (t) => String(t).trim().toLowerCase();
const escapeRe = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
export const configRepoName = (owner) => (OWNER_RE.test(owner || '') ? `${owner}/${owner}-spillproof-config` : null);

// The owner of a GitHub address (https or ssh form), or null.
export function ownerOfUrl(url) {
  const m = /github\.com[:/]([A-Za-z0-9-]+)\/[^/\s]+?(?:\.git)?\/?$/.exec(String(url || '').trim());
  return m ? m[1] : null;
}

// The program that talks to GitHub: gh, with the sign-in variables it needs and no list variable.
const ghEnv = (env) => Object.fromEntries(['PATH', 'HOME', 'GH_TOKEN', 'GITHUB_TOKEN', 'GH_HOST', 'GH_CONFIG_DIR', 'XDG_CONFIG_HOME'].filter((k) => env[k] !== undefined).map((k) => [k, env[k]]));
// A call to GitHub that gets no answer in time ends with status TIMED_OUT: the wait is the list wait, never past the run's own deadline.
export const TIMED_OUT = 124;
const listWait = (env = process.env) => waitLeft(limitMs('SPILLPROOF_LIST_TIMEOUT_MS', LIST_WAIT_MS, env));
export function ghRunner(env = process.env) {
  const e = ghEnv(env);
  return (args, input) => {
    const r = spawnSync('gh', args, { env: e, input, encoding: 'utf8', timeout: listWait(env), killSignal: 'SIGKILL', maxBuffer: 1 << 26 });
    return { status: r.error ? (r.error.code === 'ETIMEDOUT' ? TIMED_OUT : 127) : r.status, stdout: r.stdout || '', stderr: r.stderr || '' };
  };
}

// 'private' | 'public' | 'missing' | 'error'
export function inspectRepo(gh, full) {
  const r = gh(['api', `repos/${full}`, '--jq', '.private']);
  if (r.status === 0) { const v = r.stdout.trim(); return v === 'true' ? 'private' : v === 'false' ? 'public' : 'error'; }
  if (r.status === TIMED_OUT) return 'timeout';
  return /404|Not Found/i.test(r.stderr) ? 'missing' : 'error';
}

const TIMEOUT_FAULT = { rule: 'config-repo-timeout', why: 'GitHub did not answer in time, so the private list could not be read and nothing was screened: check the network and your sign-in, then push again' };
const NAMES_FAULT = { rule: 'config-repo-names-unreadable', why: 'the list of private repository names could not be read, so the repository-name guard would be off: check your sign-in, then push again' };
const PUBLIC = { rule: 'config-repo-public', why: 'the config repository is public: nothing is read from it; make it private, then run again' };
const stateFault = (s) => (s === 'public' ? PUBLIC
  : s === 'timeout' ? TIMEOUT_FAULT
  : s === 'missing' ? { rule: 'config-repo-missing', why: 'the config repository does not exist: run spillproof --setup' }
    : { rule: 'config-repo-unreadable', why: 'the config repository cannot be checked: sign in with gh and run again' });

// Words, patterns and exceptions of the two files. Never prints.
export function parseConfig(wordsText, exceptionsText = '') {
  const words = []; const patterns = []; const skipped = new Set();
  for (const raw of String(exceptionsText).split('\n')) {
    const l = raw.trim(); if (!l || l.startsWith('#')) continue;
    const cut = l.search(/\t|\|/);
    const term = cut < 0 ? l : l.slice(0, cut); const why = cut < 0 ? '' : l.slice(cut + 1);
    if (term.trim() && why.trim()) skipped.add(norm(term.trim()));
  }
  for (const raw of String(wordsText).split('\n')) {
    const l = raw.trim(); if (!l || l.startsWith('#')) continue;
    if (l.startsWith('re:')) { const p = l.slice(3).trim(); if (p) patterns.push(p); continue; }
    if (!skipped.has(norm(l))) words.push(l);
  }
  return { words, patterns, skipped: [...skipped] };
}

const readFile = (gh, full, name) => gh(['api', `repos/${full}/contents/${name}`, '-H', 'Accept: application/vnd.github.raw']);

const ONE_CALL = 'query($o:String!,$n:String!){repository(owner:$o,name:$n){isPrivate w:object(expression:"HEAD:words.txt"){...on Blob{text}} x:object(expression:"HEAD:exceptions.txt"){...on Blob{text}}} o:repositoryOwner(login:$o){repositories(privacy:PRIVATE,ownerAffiliations:OWNER,first:100){nodes{name} pageInfo{hasNextPage}}}}';

// One call to GitHub for the privacy of the repository and both files, or null when the answer is not the one expected
// (the three separate reads then give the precise fault).
const oneCallArgs = (owner, name) => ['api', 'graphql', '-f', `query=${ONE_CALL}`, '-f', `o=${owner}`, '-f', `n=${name}`];

// The same call, started now without waiting: a promise of { status, stdout } that is never rejected. A push starts it beside its question to
// the remote, so the two waits on the network run together; withDefaultList takes the answer as `first`.
export function startConfigRead({ remoteUrl, env = process.env }) {
  const owner = ownerOfUrl(remoteUrl);
  if (!owner || !configRepoName(owner)) return Promise.resolve(null);
  return new Promise((resolve) => {
    let out = ''; let done = false; const t0 = Date.now();
    const end = (status) => { if (!done) { done = true; resolve({ status, stdout: out, stderr: '', ms: Date.now() - t0 }); } };
    try {
      const c = spawn('gh', oneCallArgs(owner, `${owner}-spillproof-config`), { env: ghEnv(env), stdio: ['ignore', 'pipe', 'ignore'], timeout: listWait(env), killSignal: 'SIGKILL' });
      c.stdout.on('data', (d) => { out += d; });
      c.on('error', () => end(127));
      c.on('close', (code) => end(code === null ? TIMED_OUT : code));
    } catch { end(127); }
  });
}

function readInOneCall(gh, owner, name, first) {
  const r = first || gh(oneCallArgs(owner, name));
  if (r.status !== 0) return null;
  try {
    const repo = JSON.parse(r.stdout).data.repository;
    if (!repo || repo.isPrivate !== true || !repo.w || typeof repo.w.text !== 'string') return null;
    const o = JSON.parse(r.stdout).data.o;
    const conn = o && o.repositories;
    // More than one page of private repositories: the names come from one listing instead.
    const names = conn && Array.isArray(conn.nodes) && !(conn.pageInfo && conn.pageInfo.hasNextPage) ? conn.nodes.map((n) => n && n.name) : null;
    return { words: repo.w.text, exceptions: repo.x && typeof repo.x.text === 'string' ? repo.x.text : '', names };
  } catch { return null; }
}

// The private repository names of an owner, from one listing (the fallback of the one call).
function listPrivateNames(gh, owner) {
  const r = gh(['repo', 'list', owner, '--visibility', 'private', '--limit', '1000', '--json', 'name', '--jq', '.[].name']);
  return r.status === 0 ? r.stdout.split('\n') : r.status === TIMED_OUT ? null : false;
}

// Private repository names as words: no short name, not the config repository itself, and a term listed in exceptions.txt
// (with its reason) is taken out, so an ordinary-word name is allowed on purpose.
function repoNameWords(names, exceptionsText, owner) {
  const skipped = new Set(parseConfig('', exceptionsText).skipped);
  const own = norm(`${owner}-spillproof-config`);
  const seen = new Set();
  return (names || []).map((n) => String(n || '').trim()).filter((n) => {
    const k = norm(n);
    if (n.length < 3 || k === own || skipped.has(k) || seen.has(k)) return false;
    seen.add(k); return true;
  });
}

// { lines } held in memory, or { rule, why }: each word as a pattern that matches it as it is, each `re:` entry as its own pattern.
// Checks the repository is private before it reads a file.
export function readConfigRepo({ gh: gh0, owner, first = null }) {
  // The extra calls after the first answer (the fallback reads), their time and the calls that ran out of time: numbers for the activity record.
  const stats = { tries: 0, retryMs: 0, waits: first && first.status === TIMED_OUT ? 1 : 0 };
  const gh = (args, input) => {
    const t = Date.now(); const r = gh0(args, input); const ms = Date.now() - t;
    if (stats.calls++ >= (first ? 0 : 1)) { stats.tries++; stats.retryMs += ms; }
    if (r.status === TIMED_OUT) stats.waits++;
    return r;
  };
  stats.calls = 0;
  const r = readConfigRepoInner({ gh, owner, first });
  return { ...r, stats: { tries: stats.tries, retryMs: stats.retryMs, waits: stats.waits } };
}
function readConfigRepoInner({ gh, owner, first }) {
  const full = configRepoName(owner);
  if (!full) return { rule: 'config-repo-missing', why: 'no owner to look for a config repository' };
  // GitHub that does not answer in time stops the read at once: the three separate reads below would wait on the same silence again.
  const firstRead = first || gh(oneCallArgs(owner, full.split('/')[1]));
  if (firstRead.status === TIMED_OUT) return TIMEOUT_FAULT;
  const one = readInOneCall(gh, owner, `${owner}-spillproof-config`, firstRead);
  if (one) {
    const { words, patterns } = parseConfig(one.words, one.exceptions);
    const listed = one.names || listPrivateNames(gh, owner);
    if (listed === null) return TIMEOUT_FAULT;
    if (listed === false) return NAMES_FAULT;
    const names = repoNameWords(listed, one.exceptions, owner);
    return { lines: [...new Set([...words, ...names].map(escapeRe)), ...patterns] };
  }
  const s = inspectRepo(gh, full);
  if (s === 'timeout') return TIMEOUT_FAULT;
  if (s !== 'private') return stateFault(s);
  const w = readFile(gh, full, 'words.txt');
  if (w.status === TIMED_OUT) return TIMEOUT_FAULT;
  if (w.status !== 0) return { rule: 'config-repo-unreadable', why: 'the config repository holds no readable words.txt' };
  const x = readFile(gh, full, 'exceptions.txt');
  if (x.status === TIMED_OUT) return TIMEOUT_FAULT;
  const xt = x.status === 0 ? x.stdout : '';
  const { words, patterns } = parseConfig(w.stdout, xt);
  const listed = listPrivateNames(gh, owner);
  if (listed === null) return TIMEOUT_FAULT;
  if (listed === false) return NAMES_FAULT;
  const names = repoNameWords(listed, xt, owner);
  return { lines: [...new Set([...words, ...names].map(escapeRe)), ...patterns] };
}

// Nothing set: the private list command is the one that reads the default repository of the checked repository's owner
// (`spillproof --config-list <owner>`). A command that is set, or a CI run, keeps its own way. -> { opts } or { fault }.
export function withDefaultList({ opts, env = process.env, remoteUrl, gh, cli, first = null, node = process.execPath }) {
  if (opts.ci || opts.privateListCommand || (opts.privateSources && opts.privateSources.length) || env.SPILLPROOF_PRIVATE_LIST_COMMAND) return { opts };
  const owner = ownerOfUrl(remoteUrl);
  if (!owner || !configRepoName(owner)) return { opts };
  const t0 = Date.now();
  const r = readConfigRepo({ gh: gh || ghRunner(env), owner, first });
  // list: the wait for the first answer plus the time to read the rest; the part is a time, never a word.
  const stats = { ...r.stats, list: (first?.ms || 0) + (Date.now() - t0) };
  if (r.rule) return { fault: `${r.rule}: ${r.why}`, stats };
  // The lines read here also go on in memory (privateLines), so a push does not read the repository a second time through the command.
  return { opts: { ...opts, privateListCommand: `'${node}' '${cli}' --config-list ${owner}`, privateLines: r.lines }, stats };
}

// First entries found on this machine: { kind, value }. Names only; no key, no password, no file text.
function machineCandidates({ gh, owner, host = os.hostname(), home = os.homedir(), tailnet = null, exclude = [] }) {
  const out = []; const seen = new Set(exclude.map((e) => e.toLowerCase()));
  const add = (kind, value) => { const v = String(value || '').trim(); if (v.length < 3 || seen.has(v.toLowerCase())) return; seen.add(v.toLowerCase()); out.push({ kind, value: v }); };
  const r = gh(['repo', 'list', owner, '--visibility', 'private', '--limit', '200', '--json', 'name', '--jq', '.[].name']);
  if (r.status === 0) r.stdout.split('\n').forEach((n) => add('private repository', n));
  add('machine name', host); add('machine name', host.split('.')[0]);
  if (tailnet) add('tailnet name', tailnet);
  add('home folder', path.basename(home));
  return out;
}

// The tailnet name of this machine from the tailscale program, or null.
export function tailnetName() {
  const r = spawnSync('tailscale', ['status', '--json'], { encoding: 'utf8', timeout: 5000 });
  if (r.error || r.status !== 0) return null;
  try { const j = JSON.parse(r.stdout); return (j.CurrentTailnet && j.CurrentTailnet.Name) || j.MagicDNSSuffix || null; } catch { return null; }
}

const WORDS_HEAD = `# One word or pattern a line. Lines that start with # are comments.
# A plain line is a word, name or path that must never reach a public place.
# A line that starts with re: is a regular expression (case-insensitive).
`;
const EXCEPTIONS_TEXT = `# One term a line, then a tab and the reason it is allowed. A term listed here is taken out of words.txt.
# A line with no reason is ignored.
# example-term<TAB>the reason it is safe to publish
`;
const README_TEXT = `# Spillproof config

This repository is private and holds your private list. Never make it public: Spillproof refuses to read a public one.

- words.txt: one word or pattern a line, with short comments. A line that starts with re: is a pattern.
- exceptions.txt: a term, a tab, then the reason it is allowed. A listed term is taken out of words.txt.
- Keep no key or password here.

Setup made this repository once. Run it again on another machine: it changes nothing here.
`;

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');

// Setup. `ask(candidate)` and `confirm(plan)` are the person's own prompts; `log` gets rules and counts only.
//   -> { ok, changed, rule?, why? }
export function setupConfigRepo({ owner, gh, confirm, ask, tailnet = null, host, home, log = () => {} }) {
  const full = configRepoName(owner);
  if (!full) return { ok: false, changed: false, rule: 'config-repo-owner', why: 'the owner name is not a valid GitHub name' };
  const state = inspectRepo(gh, full);
  if (state === 'public') { log(PUBLIC.why); return { ok: false, changed: false, ...PUBLIC }; }
  if (state === 'error') { const f = stateFault('error'); log(f.why); return { ok: false, changed: false, ...f }; }
  if (state === 'private') { log('the config repository is there and private: nothing changed'); return { ok: true, changed: false }; }

  log(`will make a private repository ${full} with Actions, issues and wiki off, holding words.txt, exceptions.txt and README.md`);
  if (!confirm({ repo: full })) { log('stopped: nothing made'); return { ok: false, changed: false, rule: 'config-repo-declined', why: 'you did not agree to make it' }; }
  const made = gh(['repo', 'create', full, '--private']);
  if (made.status !== 0) {
    const why = `the repository could not be made: ask an administrator of ${owner} to run: gh repo create ${full} --private`;
    log(why);
    return { ok: false, changed: false, rule: 'config-repo-create-denied', why };
  }
  gh(['api', '-X', 'PATCH', `repos/${full}`, '-F', 'has_issues=false', '-F', 'has_wiki=false', '-F', 'has_projects=false']);
  const actions = gh(['api', '-X', 'PUT', `repos/${full}/actions/permissions`, '-F', 'enabled=false']);
  // GitHub must report it as private before one word is written.
  if (inspectRepo(gh, full) !== 'private') { log('stopped: GitHub does not report the new repository as private; nothing written'); return { ok: false, changed: true, rule: 'config-repo-not-private', why: 'GitHub does not report the new repository as private; nothing was written' }; }
  if (actions.status !== 0) log('Actions could not be turned off: turn them off in the repository settings');

  const candidates = machineCandidates({ gh, owner, host, home, tailnet, exclude: [`${owner}-spillproof-config`] });
  const accepted = candidates.filter((c) => ask(c));
  log(`${accepted.length} of ${candidates.length} first entries accepted`);
  const words = `${WORDS_HEAD}${accepted.map((c) => `${c.value}\n`).join('')}`;
  const files = [['words.txt', words], ['exceptions.txt', EXCEPTIONS_TEXT], ['README.md', README_TEXT]];
  let wrote = 0;
  for (const [name, text] of files) {
    if (readFile(gh, full, name).status === 0) continue; // an existing file is never overwritten
    const r = gh(['api', '-X', 'PUT', `repos/${full}/contents/${name}`, '-f', `message=Add ${name}`, '-f', `content=${b64(text)}`]);
    if (r.status === 0) wrote++; else log(`${name} could not be written`);
  }
  log(`made ${full}: ${wrote} files written`);
  return { ok: wrote === files.length, changed: true };
}
