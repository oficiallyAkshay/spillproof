// One audit of a whole repository: a folder or a GitHub repository. It reads every file, every commit of every branch and tag
// (messages and identities), and on GitHub also issue and pull request text with comments and reviews (closed ones too), commit
// comments, releases with their files, and the hidden data of the images the text shows. It changes nothing in the repository
// and never returns the text it matched: a finding is a rule, a place and a count.
// The audit reaches GitHub only through the user's own `gh` (and `curl` for an image the text links); no module here opens a connection.
// A part that cannot be read is named in `unreadable` and fails the audit: it never counts as clean.
//   result: { pass, findings: [{ rule, where, count }], unreadable: [{ part, why }], notes, parts: [{ part, state }] }
import { readDmg } from './dmg.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { runGate } from './gate.mjs';
import { findingsDir as defFindingsDir, cleanEnv } from './env.mjs';
import { readPrivate, privateToml } from './privaterules.mjs';
import { textFindings } from './gitleaks.mjs';
import { makeTextScanner, loadPatterns } from './content.mjs';
import { imageMetadata, exiftoolPath, exiftoolHasMeta } from './images.mjs';
import { bytesRule, textRule } from './exports.mjs';
import { IMAGE_EXT } from './allowlist.mjs';
import { isBinary, walk } from './files.mjs';

const MAX_ASSET = 200 * 1024 * 1024;
// Rules that say a read failed, not that a leak was found.
const READ_FAIL = /(?:^|-)unreadable$|^git-status-failed$/;
const REPO = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/;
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
  return out;
}

export function runAudit({ target, opts = {}, gh, env = process.env, clone, fetchBytes, log = () => {}, resume = false, findingsDir }) {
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
    if (state.done[name]) { log(`[${i}/${plan.length}] ${name}: kept from the earlier run`); data[name] = state.done[name].data; all.push(...state.done[name].findings); parts.push({ part: name, state: 'kept' }); return; }
    log(`[${i}/${plan.length}] ${name}`);
    const r = fn();
    const bad = r.unreadable || [];
    for (const why of bad) unreadable.push({ part: name, why });
    data[name] = r.data;
    all.push(...r.findings);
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
      const res = runGate(dir, { ...opts, findingsDir: outDir, dedupHistory: true, progress: (m) => log(m) });
      if (res.fault) bad.push(res.fault.split('\n')[0].slice(0, 200));
      const findings = [];
      for (const f of res.findings) { if (READ_FAIL.test(f.rule)) bad.push(`${f.rule} at ${f.file}`); else findings.push(f); }
      for (const n of res.notes) if (/skipped|^history: /.test(n)) notes.push(n);
      return { findings, unreadable: bad };
    });
    if (t.kind === 'github') githubText({ t, opts, gh, env, fetchBytes, step, data, notes });
  } finally { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); if (prevLimit === undefined) delete process.env.SPILLPROOF_LIMIT; else process.env.SPILLPROOF_LIMIT = prevLimit; }

  const findings = group(all);
  const pass = findings.length === 0 && unreadable.length === 0;
  if (pass) try { fs.rmSync(stateFile, { force: true }); } catch { /* left */ }
  return { pass, findings, unreadable, notes, parts, target: t.kind === 'folder' ? 'folder' : t.full };
}

// The text parts of a GitHub repository.
function githubText({ t, opts, gh, env, fetchBytes, step, data, notes }) {
  const F = t.full;
  // The same rules a tree file gets: the public and private rules in gitleaks, then the pattern file and the class rules.
  const command = opts.privateListCommand || env.SPILLPROOF_PRIVATE_LIST_COMMAND || '';
  let extraToml; let listFault = null;
  if (command) { const l = readPrivate({ command }, env); if (l.fault) listFault = 'private list: the command did not answer'; else extraToml = privateToml(l.lines, opts.owner || F.split('/')[0]); }
  const pat = loadPatterns(opts.patternFile, opts.patternText);
  const scan = makeTextScanner({ patterns: pat.patterns, contacts: { publicContacts: opts.publicContacts || [], fakeAllow: opts.fakeAllow || [] }, classes: { ticketTeams: opts.ticketTeams, privateRepoNames: opts.privateRepoNames } });
  // texts: [[where, text]] -> findings and read failures
  const readTexts = (texts) => {
    const findings = []; const unreadable = [];
    if (listFault) unreadable.push(listFault);
    for (const [where, text] of texts) {
      for (const r of scan(text, where)) findings.push({ rule: r, file: where });
      const byText = textRule(text, where); if (byText) findings.push({ rule: byText, file: where });
    }
    if (texts.length) {
      const tf = textFindings(texts, env, extraToml);
      if (tf.fault) unreadable.push(tf.fault.split('\n')[0].slice(0, 200)); else findings.push(...tf.findings.map((f) => ({ rule: f.rule, file: f.file })));
    }
    return { findings, unreadable };
  };
  const urlsOf = (where, text) => {
    const out = [];
    for (const m of String(text).matchAll(/!\[[^\]]*\]\((https?:\/\/[^)\s]+)|<img\b[^>]*?\bsrc=["'](https?:\/\/[^"']+)/gi)) out.push([where, m[1] || m[2]]);
    return out;
  };
  // A list of the API, one JSON line for each item (the jq turns each into an array).
  const list = (endpoint, jq) => {
    const r = gh(['api', '--paginate', endpoint, '--jq', jq]);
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
  textPart('issues', `repos/${F}/issues?state=all&per_page=100`, '.[] | [.number, .title, .body, (.pull_request != null)]', ([n, title, body, pr], add, nums) => {
    const k = pr ? 'pull-request' : 'issue'; if (pr) nums.push(n);
    add(`${k}:${n}:title`, title); add(`${k}:${n}:body`, body);
  });
  textPart('comments', `repos/${F}/issues/comments?per_page=100`, '.[] | [.id, .body]', ([id, body], add) => add(`comment:${id}`, body));
  textPart('review-comments', `repos/${F}/pulls/comments?per_page=100`, '.[] | [.id, .body]', ([id, body], add) => add(`review-comment:${id}`, body));
  step('reviews', () => {
    const findings = []; const unreadable = []; const images = [];
    for (const n of data.issues?.nums || []) {
      const l = list(`repos/${F}/pulls/${n}/reviews?per_page=100`, '.[] | [.id, .body]');
      if (l.why) { unreadable.push(l.why); continue; }
      const texts = l.items.filter(([, b]) => b).map(([id, b]) => [`review:${n}:${id}`, String(b)]);
      for (const [w, x] of texts) images.push(...urlsOf(w, x));
      const r = readTexts(texts); findings.push(...r.findings); unreadable.push(...r.unreadable);
    }
    return { findings, unreadable: [...new Set(unreadable)], data: { images } };
  });
  textPart('commit-comments', `repos/${F}/comments?per_page=100`, '.[] | [.id, .body]', ([id, body], add) => add(`commit-comment:${id}`, body));
  step('releases', () => {
    const l = list(`repos/${F}/releases?per_page=100`, '.[] | [.id, .tag_name, .name, .body, [.assets[] | [.id, .name]]]');
    if (l.why) return { findings: [], unreadable: [l.why], data: { images: [] } };
    const texts = []; const images = []; const unreadable = []; const findings = [];
    for (const [, tag, name, body, assets] of l.items) {
      for (const [k, x] of [['name', name], ['body', body], ['tag', tag]]) if (x) { texts.push([`release:${tag}:${k}`, String(x)]); if (k === 'body') images.push(...urlsOf(`release:${tag}:body`, x)); }
      for (const [aid, aname] of assets) {
        const where = `release:${tag}:asset:${aname}`;
        texts.push([where, aname]);
        const b = gh.bytes(['api', '-H', 'Accept: application/octet-stream', `repos/${F}/releases/assets/${aid}`]);
        if (b.status !== 0 || !b.stdout) { unreadable.push(`release file ${where} could not be downloaded`); continue; }
        const r = checkAsset(where, aname, b.stdout, env, extraToml); findings.push(...r.findings); unreadable.push(...r.unreadable);
      }
    }
    const r = readTexts(texts);
    return { findings: [...findings, ...r.findings], unreadable: [...unreadable, ...r.unreadable], data: { images } };
  });
  step('images', () => {
    const seen = new Set(); const findings = []; const unreadable = []; let external = 0;
    for (const part of ['issues', 'comments', 'review-comments', 'reviews', 'commit-comments', 'releases']) {
      for (const [where, url] of data[part]?.images || []) {
        if (seen.has(url)) continue; seen.add(url);
        if (!GH_IMAGE.test(url)) { external++; continue; }
        const b = fetchBytes(url);
        if (!b) { unreadable.push(`image in ${where} could not be downloaded`); continue; }
        const r = checkAsset(`image:${where}`, new URL(url).pathname.split('/').pop() || 'image', b, env, extraToml, true); findings.push(...r.findings); unreadable.push(...r.unreadable);
      }
    }
    if (external) notes.push(`${external} image${external === 1 ? '' : 's'} on other hosts than GitHub not read`);
    return { findings, unreadable, data: {} };
  });
  notes.push('GitHub discussions and the wiki are not read');
}

// One downloaded file: image metadata, database or message export bytes, key and private text, and (for an archive) its files.
function checkAsset(where, name, buf, env, extraToml, imageOnly = false) {
  const findings = []; const unreadable = [];
  const add = (rule, w = where) => findings.push({ rule, file: w });
  if (buf.length > MAX_ASSET) return { findings, unreadable: [`${where} is too large to read`] };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-asset-'));
  try {
    const scanned = [];
    const one = (w, n, b) => {
      const ext = path.extname(n).slice(1).toLowerCase();
      const byBytes = bytesRule(b); if (byBytes) add(byBytes, w);
      const abs = path.join(dir, `f.${ext || 'bin'}`);
      fs.writeFileSync(abs, b);
      const isImg = IMAGE_EXT.has(ext) || (!ext && imageOnly);
      if (isImg || imageOnly) {
        const meta = imageMetadata(abs, ext || 'png');
        if (!meta) add('binary-file', w); else for (const m of meta) { add('image-metadata', w); scanned.push([w, m.text]); }
        if (exiftoolPath() && exiftoolHasMeta(abs)) add('image-metadata', w);
        if (ext !== 'svg') return;
      }
      scanned.push([w, b.toString(isBinary(b) ? 'latin1' : 'utf8')]);
      if (!isBinary(b)) { const r = textRule(b.toString('utf8'), w); if (r) add(r, w); }
    };
    const ext = path.extname(name).toLowerCase();
    const unpack = /\.(?:tar\.gz|tgz|tar|tar\.bz2|tar\.xz)$/i.test(name) ? ['tar', ['-xf']] : ext === '.zip' ? ['unzip', ['-qq', '-o']] : null;
    if (unpack) {
      const arc = path.join(dir, `archive${ext}`); fs.writeFileSync(arc, buf);
      const out = path.join(dir, 'out'); fs.mkdirSync(out);
      const r = unpack[0] === 'tar' ? spawnSync('tar', ['-xf', arc, '-C', out], { env: cleanEnv() }) : spawnSync('unzip', ['-qq', '-o', arc, '-d', out], { env: cleanEnv() });
      if (r.status !== 0) unreadable.push(`${where} is an archive that could not be opened`);
      else for (const f of walk(out)) { if (f.endsWith('/')) continue; try { one(`${where}!${f}`, f, fs.readFileSync(path.join(out, f))); } catch { unreadable.push(`${where}!${f} could not be read`); } }
    } else if (ext === '.dmg') {
      const d = readDmg(buf);
      if (d.why) unreadable.push(`${where} is a disk image that this audit cannot open: ${d.why}`);
      else one(`${where}!disk`, 'disk.bin', d.data);
    } else if (/\.(?:gz|bz2|xz|7z|rar|zst|jar|whl|deb|rpm|pkg|msi|exe)$/i.test(name)) {
      unreadable.push(`${where} is a packed file that this audit cannot open`);
    } else one(where, name, buf);
    if (scanned.length) {
      const tf = textFindings(scanned, env, extraToml);
      if (tf.fault) unreadable.push(tf.fault.split('\n')[0].slice(0, 200)); else findings.push(...tf.findings.map((f) => ({ rule: f.rule, file: f.file })));
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  return { findings, unreadable };
}

// What the command line gives in place of the injected readers.
export function defaultGh(env = process.env) {
  const keep = ['PATH', 'HOME', 'GH_TOKEN', 'GITHUB_TOKEN', 'GH_HOST', 'GH_CONFIG_DIR', 'XDG_CONFIG_HOME'];
  const e = Object.fromEntries(keep.filter((k) => env[k] !== undefined).map((k) => [k, env[k]]));
  const run = (args) => { const r = spawnSync('gh', args, { env: e, encoding: 'utf8', timeout: 900000, maxBuffer: 1 << 30 }); return { status: r.error ? 127 : r.status, stdout: r.stdout || '', stderr: r.stderr || '' }; };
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
