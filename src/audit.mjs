// One audit of a whole repository: a folder or a GitHub repository. It reads every file, every commit of every branch and tag
// (messages and identities), and on GitHub also issue and pull request text with comments and reviews (closed ones too), commit
// comments, releases with their files, and the hidden data of the images the text shows. It changes nothing in the repository
// and never returns the text it matched: a finding is a rule, a place and a count.
// The audit reaches GitHub only through the user's own `gh` (and `curl` for an image the text links); no module here opens a connection.
// A part that cannot be read is named in `unreadable` and fails the audit: it never counts as clean.
//   result: { pass, findings: [{ rule, where, count }], unreadable: [{ part, why }], notes, parts: [{ part, state }] }
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { addAll, runGate } from './gate.mjs';
import { findingsDir as defFindingsDir, cleanEnv } from './env.mjs';
import { homeOf as recordHome } from './activity.mjs';
import { readPrivate, privateToml } from './privaterules.mjs';
import { textFindings } from './gitleaks.mjs';
import { makeTextScanner, loadPatterns } from './content.mjs';
import { textRule } from './exports.mjs';
import { checkAsset, readFiles, MAX_ASSET } from './asset.mjs';
import { readMany } from './assetpool.mjs';

// Rules that say a read failed, not that a leak was found.
const READ_FAIL = /(?:^|-)unreadable$|^git-status-failed$/;
const REPO = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/;
// Why a part or a text was not read, as one word. The word is counted and printed; the longer `why` names the place.
// The words: rate-limited, github-error, not-found, too-large, packed-file, scanner-failed, private-list, other.
function reasonOf(why) {
  const w = String(why);
  if (/rate limit|abuse|secondary|HTTP 429|\b429\b/i.test(w)) return 'rate-limited';
  if (/\b(?:404|410)\b|not found|was removed/i.test(w)) return 'not-found';
  if (/too large/i.test(w)) return 'too-large';
  if (/packed file|disk image|archive that could not|not opened here/i.test(w)) return 'packed-file';
  if (/private list/i.test(w)) return 'private-list';
  if (/gitleaks|scanner|could not be scanned|did not finish/i.test(w)) return 'scanner-failed';
  if (/GitHub did not answer|GitHub gave|could not be downloaded|could not be cloned|could not be fetched|helper that reads/i.test(w)) return 'github-error';
  return 'other';
}
const countBy = (list) => { const m = {}; for (const u of list) { const r = reasonOf(u.why); m[r] = (m[r] || 0) + 1; } return m; };
const GH_IMAGE = /^https:\/\/(?:github\.com\/user-attachments\/|github\.com\/[^/]+\/[^/]+\/assets\/|(?:private-)?user-images\.githubusercontent\.com\/|raw\.githubusercontent\.com\/)/;

// { kind: 'folder', dir } | { kind: 'github', full } | { fault }
export function parseTarget(t) {
  const s = String(t || '').trim();
  if (!s) return { fault: 'no folder or GitHub repository given' };
  if (fs.existsSync(s)) return fs.statSync(s).isDirectory() ? { kind: 'folder', dir: path.resolve(s) } : { fault: `${s} is not a folder` };
  const m = /^(?:https:\/\/github\.com\/|git@github\.com:)([A-Za-z0-9-]+\/[A-Za-z0-9._-]+?)(?:\.git)?\/?$/.exec(s);
  const full = m ? m[1] : s;
  return REPO.test(full) ? { kind: 'github', full } : { fault: `no folder at ${s}, and it is not a GitHub repository (owner/name)` };
}

const place = (f) => String(f.file);
const group = (list) => {
  const m = new Map();
  for (const f of list) { const k = `${f.rule}\0${place(f)}`; m.set(k, (m.get(k) || 0) + (f.count || 1)); }
  return [...m].map(([k, count]) => { const [rule, where] = k.split('\0'); return { rule, where, count }; })
    .sort((a, b) => a.rule.localeCompare(b.rule) || a.where.localeCompare(b.where));
};

// The one line and the table (rule, where, how many). Never the found text.
export function auditLines(res) {
  const n = res.findings.reduce((s, f) => s + f.count, 0);
  const head = res.pass ? 'CLEAN' : n ? `FAIL (${n} find${n === 1 ? '' : 's'}${res.unreadable.length ? `, ${res.unreadable.length} part${res.unreadable.length === 1 ? '' : 's'} not read` : ''})` : `FAIL (${res.unreadable.length} part${res.unreadable.length === 1 ? '' : 's'} not read)`;
  const out = [head];
  if (res.findings.length) { out.push('rule\twhere\tcount'); for (const f of res.findings) out.push(`${f.rule}\t${f.where}\t${f.count}`); }
  for (const u of res.unreadable) out.push(`not read\t${u.part}\t${u.why}`);
  // The same parts by reason, so a person sees how many of each kind and what to do about it. Counts and reasons only.
  for (const [reason, n] of Object.entries(res.unreadableBy || {})) out.push(`not read by reason\t${reason}\t${n}`);
  return out;
}

export function runAudit({ target, opts = {}, gh, env = process.env, clone, fetchBytes, log = () => {}, resume = false, findingsDir, wait = sleepMs, maxText = MAX_TEXT }) {
  const t = parseTarget(target);
  if (t.fault) throw new Error(t.fault);
  const notes = []; const all = []; const unreadable = []; const parts = [];
  const outDir = findingsDir || opts.findingsDir || defFindingsDir(env);
  fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
  const stateFile = path.join(outDir, `audit-${crypto.createHash('sha1').update(t.kind === 'folder' ? t.dir : t.full).digest('hex').slice(0, 12)}.json`);
  let state = { done: {} };
  if (resume) try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { /* nothing to go on from */ }
  const save = () => { fs.writeFileSync(stateFile, JSON.stringify(state), { mode: 0o600 }); try { fs.chmodSync(stateFile, 0o600); } catch { /* not ours */ } };
  const plan = t.kind === 'folder' ? ['files-and-history'] : ['files-and-history', 'issues', 'comments', 'review-comments', 'reviews', 'commit-comments', 'releases', 'images'];
  const data = {};
  let tmp = null;
  const step = (name, fn) => {
    const i = plan.indexOf(name) + 1;
    if (state.done[name]) { log(`[${i}/${plan.length}] ${name}: kept from the earlier run`); data[name] = state.done[name].data; addAll(all, state.done[name].findings); parts.push({ part: name, state: 'kept' }); return; }
    log(`[${i}/${plan.length}] ${name}`);
    const r = fn();
    const bad = r.unreadable || [];
    for (const why of bad) unreadable.push({ part: name, why });
    data[name] = r.data;
    addAll(all, r.findings);
    parts.push({ part: name, state: bad.length ? 'not read' : 'read' });
    // A part with a part not read is not marked done: a later run reads it again.
    if (!bad.length) { state.done[name] = { findings: r.findings, data: r.data }; save(); }
  };

  // Every gitleaks run of an audit is on at most 2 cores at low priority.
  const prevLimit = process.env.SPILLPROOF_LIMIT; process.env.SPILLPROOF_LIMIT = '1';
  try {
    let dir = t.dir;
    if (t.kind === 'github') {
      tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-audit-'));
      dir = path.join(tmp, 'repo');
    }
    // 1. files and all history (every branch, tag and pull request head; commit messages and identities)
    step('files-and-history', () => {
      const bad = [];
      if (t.kind === 'github') {
        const c = clone(t.full, dir);
        if (c.status !== 0) return { findings: [], unreadable: ['the repository could not be cloned'] };
        const g = (args) => spawnSync('git', ['-C', dir, '-c', 'safe.directory=*', ...args], { env: cleanEnv(), encoding: 'utf8' });
        const f = g(['fetch', '-q', '--force', 'origin', '+refs/heads/*:refs/remotes/origin/*', '+refs/tags/*:refs/tags/*', '+refs/pull/*/head:refs/spillproof/pull/*']);
        if (f.status !== 0) bad.push('the branches, tags or pull request heads could not be fetched');
      }
      const res = runGate(dir, { ...opts, since: opts.since, findingsDir: outDir, dedupHistory: true, progress: (m) => log(m) });
      if (res.fault) bad.push(res.fault.split('\n')[0].slice(0, 200));
      const findings = [];
      for (const f of res.findings) { if (READ_FAIL.test(f.rule)) bad.push(`${f.rule} at ${f.file}`); else findings.push(f); }
      for (const n of res.notes) if (/skipped|^history: |^read only what changed/.test(n)) notes.push(n);
      return { findings, unreadable: bad };
    });
    if (t.kind === 'github') githubText({ t, opts, gh, env, fetchBytes, step, data, notes, log, wait, maxText, cacheDir: findingsDir || recordHome(env) || outDir });
  } finally { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); if (prevLimit === undefined) delete process.env.SPILLPROOF_LIMIT; else process.env.SPILLPROOF_LIMIT = prevLimit; }

  const findings = group(all);
  const pass = findings.length === 0 && unreadable.length === 0;
  if (pass) try { fs.rmSync(stateFile, { force: true }); } catch { /* left */ }
  return { pass, findings, unreadable, unreadableBy: countBy(unreadable), notes, parts, target: t.kind === 'folder' ? 'folder' : t.full };
}

const sleepMs = (ms) => { if (ms > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
// A read that failed for a reason that passes (a limit of GitHub, a server fault, a lost connection) is tried again, after a wait that grows.
const PASSES = /rate limit|abuse|secondary|HTTP (?:429|5\d\d)|\b(?:429|50[0-9])\b|timed? ?out|ETIMEDOUT|ECONNRESET|connection (?:reset|refused)|EOF|TLS|temporar|unreachable|no such host|could not resolve/i;
const TRIES = 4;
// The largest text given to the scanner in one call (count and bytes); a failed call is cut in halves until the one text that fails is found.
const BATCH_TEXTS = 400; const BATCH_BYTES = 24 * 1024 * 1024; const MAX_TEXT = 200 * 1024 * 1024; const SINGLE_FAULTS = 20;

// The text parts of a GitHub repository.
function githubText({ t, opts, gh, env, fetchBytes, step, data, notes, log, wait, maxText, cacheDir }) {
  const F = t.full;
  // opts.since: the lists GitHub can cut by time give only what changed after it.
  const sinceQ = opts.since ? `&since=${encodeURIComponent(new Date(opts.since).toISOString())}` : '';
  // The same rules a tree file gets: the public and private rules in gitleaks, then the pattern file and the class rules.
  const command = opts.privateListCommand || env.SPILLPROOF_PRIVATE_LIST_COMMAND || '';
  let extraToml; let listFault = null;
  if (command) { const l = readPrivate({ command }, env); if (l.fault) listFault = 'private list: the command did not answer'; else extraToml = privateToml(l.lines, opts.owner || F.split('/')[0]); }
  const pat = loadPatterns(opts.patternFile, opts.patternText);
  const scan = makeTextScanner({ patterns: pat.patterns, contacts: { publicContacts: opts.publicContacts || [], fakeAllow: opts.fakeAllow || [] }, classes: { ticketTeams: opts.ticketTeams, privateRepoNames: opts.privateRepoNames } });
  // The repository's own public page (and a code-scanning, pull request, issue or commit page of it) names the owner and the repository
  // in every link. The link opens a public page, so its address passes; the same word anywhere else in the text still fires.
  const ownLink = new RegExp(`https://github\\.com/${F.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:/(?:security/code-scanning|pull|issues|commit)(?:/[0-9a-f]{1,40})?)?(?![A-Za-z0-9_-])(?!\\.[A-Za-z0-9])`, 'gi');
  const withoutOwnLinks = (text) => String(text).replace(ownLink, 'https://github.com/x/y');
  // [[where, text]] -> findings and read failures, one failure for each text that cannot be scanned. The texts go to the scanner in
  // groups; a group that fails is cut in halves until the text that fails stands alone, so one bad text never leaves the rest unread.
  const scanTexts = (texts) => {
    const findings = []; const unreadable = []; let single = 0;
    const one = (batch) => {
      const tf = textFindings(batch, env, extraToml);
      if (!tf.fault) { findings.push(...tf.findings.map((f) => ({ rule: f.rule, file: f.file }))); return; }
      const why = tf.fault.split('\n')[0].slice(0, 120);
      if (batch.length > 1 && single < SINGLE_FAULTS) { const h = batch.length >> 1; one(batch.slice(0, h)); one(batch.slice(h)); return; }
      if (batch.length === 1) single++;
      for (const [w] of batch) unreadable.push(`${w} could not be scanned: ${why}`);
    };
    let group = []; let bytes = 0;
    const flush = () => { if (group.length) one(group); group = []; bytes = 0; };
    for (const tx of texts) {
      if (Buffer.byteLength(tx[1]) > maxText) { unreadable.push(`${tx[0]} is too large to read`); continue; }
      if (group.length >= BATCH_TEXTS || bytes + tx[1].length > BATCH_BYTES) flush();
      group.push(tx); bytes += tx[1].length;
    }
    flush();
    return { findings, unreadable };
  };
  // texts: [[where, text]] -> findings and read failures
  const readTexts = (texts0) => {
    const texts = texts0.map(([w, x]) => [w, withoutOwnLinks(x)]);
    const findings = []; const unreadable = [];
    if (listFault) unreadable.push(listFault);
    for (const [where, text] of texts) {
      for (const r of scan(text, where)) findings.push({ rule: r, file: where });
      const byText = textRule(text, where); if (byText) findings.push({ rule: byText, file: where });
    }
    const r = scanTexts(texts);
    findings.push(...r.findings); unreadable.push(...r.unreadable);
    return { findings, unreadable };
  };
  const urlsOf = (where, text) => {
    const out = [];
    for (const m of String(text).matchAll(/!\[[^\]]*\]\((https?:\/\/[^)\s]+)|<img\b[^>]*?\bsrc=["'](https?:\/\/[^"']+)/gi)) out.push([where, m[1] || m[2]]);
    return out;
  };
  // A list of the API, one JSON line for each item (the jq turns each into an array).
  let tried = 0;
  const ask = (args) => {
    let r;
    for (let i = 0; i < TRIES; i++) {
      r = gh(args);
      if (r.status === 0 || !PASSES.test(`${r.stderr}`)) return r;
      if (i < TRIES - 1) { tried++; wait(1000 * 2 ** i); }
    }
    return r;
  };
  const list = (endpoint, jq) => {
    const r = ask(['api', '--paginate', endpoint, '--jq', jq]);
    if (r.status !== 0) return /\b410\b/.test(r.stderr) ? { items: [] } : { why: `GitHub did not answer for ${endpoint.split('?')[0].replace(`repos/${F}/`, '')}: ${String(r.stderr).split('\n')[0].slice(0, 120)}` };
    const items = [];
    for (const l of r.stdout.split('\n')) { if (!l.trim()) continue; try { items.push(JSON.parse(l)); } catch { return { why: `GitHub gave an answer that could not be read for ${endpoint.split('?')[0].replace(`repos/${F}/`, '')}` }; } }
    return { items };
  };
  const textPart = (name, endpoint, jq, toTexts) => step(name, () => {
    const l = list(endpoint, jq);
    if (l.why) return { findings: [], unreadable: [l.why], data: { images: [] } };
    const texts = []; const images = []; const nums = [];
    for (const it of l.items) toTexts(it, (w, x) => { if (x) { texts.push([w, String(x)]); images.push(...urlsOf(w, x)); } }, nums);
    const r = readTexts(texts);
    return { ...r, data: { images, nums } };
  });
  textPart('issues', `repos/${F}/issues?state=all&per_page=100${sinceQ}`, '.[] | [.number, .title, .body, (.pull_request != null)]', ([n, title, body, pr], add, nums) => {
    const k = pr ? 'pull-request' : 'issue'; if (pr) nums.push(n);
    add(`${k}:${n}:title`, title); add(`${k}:${n}:body`, body);
  });
  textPart('comments', `repos/${F}/issues/comments?per_page=100${sinceQ}`, '.[] | [.id, .body]', ([id, body], add) => add(`comment:${id}`, body));
  textPart('review-comments', `repos/${F}/pulls/comments?per_page=100${sinceQ}`, '.[] | [.id, .body]', ([id, body], add) => add(`review-comment:${id}`, body));
  step('reviews', () => {
    const findings = []; const unreadable = []; const images = [];
    for (const n of data.issues?.nums || []) {
      const l = list(`repos/${F}/pulls/${n}/reviews?per_page=100`, '.[] | [.id, .body]');
      if (l.why) { unreadable.push(l.why); continue; }
      const texts = l.items.filter(([, b]) => b).map(([id, b]) => [`review:${n}:${id}`, String(b)]);
      for (const [w, x] of texts) images.push(...urlsOf(w, x));
      const r = readTexts(texts); addAll(findings, r.findings); unreadable.push(...r.unreadable);
    }
    return { findings, unreadable: [...new Set(unreadable)], data: { images } };
  });
  textPart('commit-comments', `repos/${F}/comments?per_page=100`, '.[] | [.id, .body]', ([id, body], add) => add(`commit-comment:${id}`, body));
  step('releases', () => {
    const l = list(`repos/${F}/releases?per_page=100`, '.[] | [.id, .tag_name, .name, .body, [.assets[] | [.id, .name, .digest]]]');
    if (l.why) return { findings: [], unreadable: [l.why], data: { images: [] } };
    const texts = []; const images = []; const unreadable = []; const findings = []; let known = 0; const todo = []; const later = []; const queued = new Set();
    const seen = readFiles({ dir: cacheDir, name: F, extraToml, env });
    for (const [, tag, name, body, assets] of l.items) {
      for (const [k, x] of [['name', name], ['body', body], ['tag', tag]]) if (x) { texts.push([`release:${tag}:${k}`, String(x)]); if (k === 'body') images.push(...urlsOf(`release:${tag}:body`, x)); }
      for (const [aid, aname, digest] of assets) {
        const where = `release:${tag}:asset:${aname}`;
        texts.push([where, aname]);
        // GitHub names the content of each file (its digest): the same content under the same name is read once, and not even downloaded again.
        const kept = seen.get(digest, aname);
        if (kept) { known++; findings.push(...kept.map(([rule, inner]) => ({ rule, file: where + inner }))); continue; }
        const j = { where, name: aname, digest, endpoint: `repos/${F}/releases/assets/${aid}` };
        // The same content under the same name in another release is read once: the later one follows the first.
        if (digest && queued.has(`${digest} ${aname}`)) later.push(j); else { if (digest) queued.add(`${digest} ${aname}`); todo.push(j); }
      }
    }
    // Files not read before: with the real `gh`, up to 4 at the same time; with an injected one, one after the other.
    // In groups of 16, so a stopped audit keeps the files of the groups it finished.
    const read = (j) => {
      let b = gh.bytes(['api', '-H', 'Accept: application/octet-stream', j.endpoint]);
      for (let i = 1; (b.status !== 0 || !b.stdout) && i < 3; i++) { tried++; wait(1000 * 2 ** i); b = gh.bytes(['api', '-H', 'Accept: application/octet-stream', j.endpoint]); }
      if (b.status !== 0 || !b.stdout) return { download: false, findings: [], unreadable: [`release file ${j.where} could not be downloaded`] };
      const r = checkAsset(j.where, j.name, b.stdout, env, extraToml);
      return { download: true, sha: crypto.createHash('sha256').update(b.stdout).digest('hex'), ...r };
    };
    for (let g = 0; g < todo.length; g += 16) {
      const group = todo.slice(g, g + 16);
      const done = gh.parallel && group.length > 1 ? readMany(group, { extraToml, env }) : group.map(read);
      group.forEach((j, i) => {
        const r = done[i]; findings.push(...r.findings); unreadable.push(...r.unreadable);
        if (r.download && !r.unreadable.length) seen.add(j.digest, j.name, { sha: r.sha }, r.findings.map((f) => [f.rule, f.file.slice(j.where.length)]));
      });
    }
    for (const j of later) {
      const kept = seen.get(j.digest, j.name);
      if (kept) { known++; findings.push(...kept.map(([rule, inner]) => ({ rule, file: j.where + inner }))); continue; }
      const r = read(j); findings.push(...r.findings); unreadable.push(...r.unreadable);
    }
    if (known) log(`releases: ${known} files with content read before were not read again`);
    const r = readTexts(texts);
    return { findings: [...findings, ...r.findings], unreadable: [...unreadable, ...r.unreadable], data: { images } };
  });
  step('images', () => {
    const seen = new Set(); const findings = []; const unreadable = []; let external = 0;
    for (const part of ['issues', 'comments', 'review-comments', 'reviews', 'commit-comments', 'releases']) {
      for (const [where, url] of data[part]?.images || []) {
        if (seen.has(url)) continue; seen.add(url);
        if (!GH_IMAGE.test(url)) { external++; continue; }
        let b = fetchBytes(url);
        for (let i = 1; !b && i < 3; i++) { tried++; wait(1000 * 2 ** i); b = fetchBytes(url); }
        if (!b) { unreadable.push(`image in ${where} could not be downloaded`); continue; }
        const r = checkAsset(`image:${where}`, new URL(url).pathname.split('/').pop() || 'image', b, env, extraToml, true); findings.push(...r.findings); unreadable.push(...r.unreadable);
      }
    }
    if (external) notes.push(`${external} image${external === 1 ? '' : 's'} on other hosts than GitHub not read`);
    return { findings, unreadable, data: {} };
  });
  if (tried) notes.push(`${tried} GitHub read${tried === 1 ? ' was' : 's were'} tried again after a limit or a fault that passes`);
  notes.push('GitHub discussions and the wiki are not read');
}

// What the command line gives in place of the injected readers.
export function defaultGh(env = process.env) {
  const keep = ['PATH', 'HOME', 'GH_TOKEN', 'GITHUB_TOKEN', 'GH_HOST', 'GH_CONFIG_DIR', 'XDG_CONFIG_HOME'];
  const e = Object.fromEntries(keep.filter((k) => env[k] !== undefined).map((k) => [k, env[k]]));
  const run = (args) => { const r = spawnSync('gh', args, { env: e, encoding: 'utf8', timeout: 900000, maxBuffer: 1 << 30 }); return { status: r.error ? 127 : r.status, stdout: r.stdout || '', stderr: r.stderr || '' }; };
  run.parallel = true;
  run.bytes = (args) => { const r = spawnSync('gh', args, { env: e, timeout: 900000, maxBuffer: MAX_ASSET + 1024 }); return { status: r.error ? 127 : r.status, stdout: r.stdout }; };
  return run;
}
export const defaultClone = (env = process.env) => (full, dest) => {
  const keep = ['PATH', 'HOME', 'GH_TOKEN', 'GITHUB_TOKEN', 'GH_HOST', 'GH_CONFIG_DIR', 'XDG_CONFIG_HOME'];
  const e = Object.fromEntries(keep.filter((k) => env[k] !== undefined).map((k) => [k, env[k]]));
  const r = spawnSync('gh', ['repo', 'clone', full, dest, '--', '--quiet'], { env: e, encoding: 'utf8', timeout: 3600000 });
  return { status: r.error ? 127 : r.status };
};
export const defaultFetchBytes = () => (url) => { const r = spawnSync('curl', ['-fsSL', '--max-time', '120', '--max-filesize', String(MAX_ASSET), '--', url], { env: cleanEnv(), maxBuffer: MAX_ASSET + 1024 }); return r.status === 0 && r.stdout && r.stdout.length ? r.stdout : null; };
