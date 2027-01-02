// The leak gate. runGate(target, opts) -> { pass, findings: [{rule,file,line}], notes: [] }
// Findings never carry match text.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { OID } from './oid.mjs';
import { findingsDir as defFindingsDir } from './env.mjs';
import { git, readBlobs, isGitRepo, walk, gitFiles, isBinary } from './files.mjs';
import { checkPath, DEFAULT_DENY_DIRS, IMAGE_EXT } from './allowlist.mjs';
import { checkIdentities, tagObjects, readCommits, unreadable } from './identity.mjs';
import { readConfigured, privateToml } from './privaterules.mjs';
import { ownerOfDir } from './where.mjs';
import { makeTextScanner, loadPatterns } from './content.mjs';
import { diffAdded } from './diffscan.mjs';
import { imageMetadata, exiftoolPath, exiftoolHasMeta } from './images.mjs';
import { packList } from './tarball.mjs';
import { runGitleaks, textFindings } from './gitleaks.mjs';
import { readHistory, blobSizes, blobHead } from './history.mjs';
import { configFault } from './cli.mjs';
import { loadRepoSettings, REPO_SETTINGS_FILE } from './reposettings.mjs';
import { nameRule, bytesRule, textRule } from './exports.mjs';
import { splitFindings } from './packs.mjs';
import { loadPolicy, pathAllowed, withPackageAllow } from './policy.mjs';

const MAX_TEXT = 16 * 1024 * 1024;

// Adds one by one: `push(...more)` passes each entry as an argument, and a list of about 120,000 overflows the call stack.
export const addAll = (list, more) => { for (const x of more) list.push(x); };

export function runGate(target, opts = {}) {
  const dir = path.resolve(target);
  const notes = []; const findings = [];
  const add = (rule, file, line = 0) => findings.push({ rule, file, line });
  // A target that is not a folder is the caller's fault, not a finding: throw, so no caller reads it as a pass.
  // The command line checks first and stops with exit 2.
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error(`no folder at ${target}`);

  const runId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomBytes(3).toString('hex')}`;
  const outDir = opts.findingsDir || defFindingsDir();
  fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
  try { fs.chmodSync(outDir, 0o700); } catch { /* not ours */ }

  const isGit = isGitRepo(dir);
  // A verdict must hold for HEAD, which is what a push publishes: a tracked file that is changed, staged or deleted on disk is a finding.
  // Untracked files are already in the tree pass. A failed status call is a finding, never a pass.
  if (isGit) {
    const st = git(dir, ['status', '--porcelain', '-z', '--untracked-files=no', '--no-renames']);
    if (st.error || st.status !== 0) add('git-status-failed', '-');
    else for (const e of st.stdout.split('\0')) if (e.length > 3) add('worktree-differs', e.slice(3));
  }
  // A gate that silently skips the private word check is not a gate: a missing, empty or stale list is a finding.
  // Only a missing list may be skipped, and only when the operator says so.
  // The owner's command gives the private list as plain lines; gitleaks matches it in memory (no hashed list then).
  const command = opts.privateListCommand || process.env.SPILLPROOF_PRIVATE_LIST_COMMAND || '';
  let extraToml;
  if (command || opts.privateSources?.length) {
    const l = readConfigured({ command, sources: opts.privateSources }, process.env);
    if (l.fault) { add('private-list-unreadable', 'private-list', 0); notes.push(l.fault); } else {
      // The account that owns this repository may appear in its own addresses, as in the push check; the same word elsewhere still fires.
      extraToml = privateToml(l.lines, opts.owner || (isGit ? ownerOfDir(dir) : null));
    }
  } else if (opts.requirePrivateList) { add('private-list-missing', 'private-list', 0); notes.push('no private list command is set: set privateListCommand in the settings file or SPILLPROOF_PRIVATE_LIST_COMMAND'); }
  else notes.push('no private list command is set: private word check skipped (the public rules ran)');
  const basePolicy = opts.policy !== undefined ? opts.policy : loadPolicy(opts.policyFile);
  const packPolicy = opts.packageMode ? withPackageAllow(basePolicy, opts.packageAllowDirs || []) : basePolicy;
  // The repository's own settings file (path and commit allowances only; every content check still runs).
  const repo = loadRepoSettings(dir, isGit);
  if (repo.shape) throw configFault(`the repository settings file ${repo.fault}`);
  if (repo.fault) { add('repo-settings-invalid', REPO_SETTINGS_FILE); notes.push(`repository settings file ${repo.fault}: no repository allowance applied`); }
  else if (repo.present) notes.push(`repository settings: ${repo.pathAllow.length} path allowances, ${repo.commitAllow.size} commit allowances (path and identity rules only)`);
  const policy = packPolicy && repo.pathAllow.length ? { ...packPolicy, pathAllow: [...packPolicy.pathAllow, ...repo.pathAllow] } : packPolicy;
  if (opts.packageMode) notes.push('package mode: package allow list applied (path rules only)');
  // A configured pattern file that cannot be read, or a line of it that does not compile, is a finding named by role, never by path.
  const pat = loadPatterns(opts.patternFile, opts.patternText);
  for (const p of pat.problems) add(p.rule, 'pattern-file', p.line);
  const scan = makeTextScanner({ patterns: pat.patterns, contacts: { publicContacts: opts.publicContacts || [], fakeAllow: opts.fakeAllow || [] }, classes: { ticketTeams: opts.ticketTeams, privateRepoNames: opts.privateRepoNames } });
  for (const p of scan.problems) add(p.rule, 'settings', p.line);
  const scanLine = (file, line, text) => { for (const r of scan(text, file)) add(r, file, line); };
  const denyDirs = opts.denyDirs || DEFAULT_DENY_DIRS;
  const ex = exiftoolPath();
  // The one byte check for a tree file and a file version only history holds: an image's metadata (read from `abs`), else binary content.
  // `read()` gives the bytes, or null to skip them. Returns the bytes when they are text, else null. An SVG is an image and text.
  const checkBytes = (id, file, abs, read) => {
    const ext = path.extname(file).slice(1).toLowerCase();
    if (IMAGE_EXT.has(ext)) {
      // A database kept under a picture's name: the first bytes decide, not the name.
      try { const fd = fs.openSync(abs, 'r'); const head = Buffer.alloc(16); fs.readSync(fd, head, 0, 16, 0); fs.closeSync(fd); const byHead = bytesRule(head); if (byHead) add(byHead, id); } catch { /* the image reader reports an unreadable file */ }
      const meta = imageMetadata(abs, ext);
      if (!meta) { if (!pathAllowed(policy, file, 'binary-file')) add('binary-file', id); } else for (const m of meta) { add('image-metadata', id, m.line || 0); scanLine(id, m.line || 0, m.text); }
      if (ex && exiftoolHasMeta(abs)) add('image-metadata', id, 0);
      if (ext !== 'svg') return null;
    }
    const buf = read();
    if (!buf) return null;
    const byBytes = bytesRule(buf); if (byBytes) add(byBytes, id);
    if (isBinary(buf)) { if (!IMAGE_EXT.has(ext) && !pathAllowed(policy, file, 'binary-file')) add('binary-file', id); return null; }
    const byText = textRule(buf.toString('utf8'), file); if (byText) add(byText, id);
    return buf;
  };

  // 1. gitleaks: working tree and full history
  // An audit (opts.dedupHistory) reads each distinct change and each distinct added line once, on a limited gitleaks.
  const dedup = Boolean(opts.dedupHistory) && isGit;
  // opts.since (a time): only the commits made after it, and the files they changed, are read.
  const sinceRevs = opts.since && isGit ? ['--all', `--since=${opts.since}`] : ['--all'];
  let hist = null;
  if (dedup) {
    const cs = readCommits(dir, sinceRevs);
    hist = cs ? readHistory(dir, cs.map((c) => c.sha), { onAdded: (label, line, text) => scanLine(label, line, text), progress: opts.progress }) : { fault: 'the commit list could not be read' };
    if (hist.fault) { findings.push(unreadable('history-changes')); notes.push(`history: ${hist.fault}`); }
  }
  const gl = runGitleaks({ dir, isGit, findingsDir: outDir, runId, extraToml, limit: dedup, history: dedup ? (hist.fault ? {} : hist) : undefined });
  const glStart = findings.length; addAll(findings, gl.findings);

  // file set: tree files plus anything that would ship
  const all = walk(dir);
  const present = new Set(all);
  const tracked = isGit ? gitFiles(dir) : null;
  const inTree = new Set(tracked || all);
  // opts.packList stands in for npm in tests that do not check the shipped package (a function, so a JSON config cannot set it).
  const pack = (opts.packList || packList)(dir);
  for (const f of pack.shipped) if (isGit && !inTree.has(f)) add('tarball-untracked', f);
  for (const i of pack.issues) findings.push(i);
  notes.push(`tarball mode: ${pack.mode}; ${pack.shipped.length} files would ship`);
  let files = [...new Set([...(tracked || all.filter((f) => !f.endsWith('/'))), ...pack.shipped])].sort();
  if (opts.since && isGit) {
    const ch = git(dir, ['log', '--all', `--since=${opts.since}`, '--name-only', '--format=', '-z']);
    if (ch.error || ch.status !== 0) add('history-unreadable', 'changed-files');
    else { const changed = new Set(ch.stdout.split('\0').map((x) => x.replace(/^\n+/, '')).filter(Boolean)); files = files.filter((f) => changed.has(f)); for (let i = findings.length - 1; i >= glStart; i--) if (!/^history/.test(findings[i].file) && !changed.has(findings[i].file)) findings.splice(i, 1); notes.push(`read only what changed since ${opts.since}: ${files.length} files`); }
  }
  const nameTexts = files.map((f) => [f, f]);
  for (const f of all.filter((x) => x.endsWith('/'))) { const r = checkPath(f, { denyDirs, policy }); if (r) add(r, f); }

  // 2/4/5/7 per-file: allowlist, path text, content text, image metadata, word list
  notes.push(ex ? 'image metadata: built-in scanner plus exiftool' : 'image metadata: exiftool absent, built-in header scanner only');
  for (const f of files) {
    if (!present.has(f)) continue;
    const abs = path.join(dir, f);
    const st = fs.lstatSync(abs);
    if (st.isSymbolicLink()) { add('symlink', f); continue; }
    const rule = checkPath(f, { dir, denyDirs, policy });
    if (rule) add(rule, f);
    scanLine(f, 0, f);
    const byName = nameRule(f); if (byName) add(byName, f);
    const buf = checkBytes(f, f, abs, () => {
      if (st.size <= MAX_TEXT) return fs.readFileSync(abs);
      if (rule !== 'secret-file') add('file-too-large', f);
      return null;
    });
    if (buf) buf.toString('utf8').split('\n').forEach((l, i) => scanLine(f, i + 1, l));
  }

  // 3. identity + history text
  if (isGit) {
    // The commit log and the tags are read once, for the identity check and the text scan.
    const commits = readCommits(dir, sinceRevs); const tags = tagObjects(dir);
    const id = checkIdentities(dir, { names: opts.allowedNames, emails: opts.allowedEmails, skipCommits: repo.commitAllow, commits, tags });
    addAll(findings, id.findings);
    // A history read that fails is a history-unreadable finding, never a skip.
    // Nothing here is read from diff text by prefix: commits and messages come NUL-separated (a message cannot hold NUL),
    // paths come from `diff-tree --raw -z` (never quoted; -m diffs a merge against each parent, so merge-only text is read), and a file's diff is its blocks of the same call's patch, where every line after the
    // first hunk header is content (a content line starts with space, + or -, never @).
    // A path or blob that only history holds gets the checks a tree file gets (path rules, image metadata, binary content).
    // A blob equal to the one in HEAD is the tree's finding already; a path still in HEAD is judged by the tree.
    const headTree = new Map(); const histSeen = new Set();
    const ls = git(dir, ['ls-tree', '-r', '-z', 'HEAD']);
    if (ls.status === 0) for (const e of ls.stdout.split('\0')) { const m = /^\d+ \w+ ([0-9a-f]+)\t([^]*)$/.exec(e); if (m) headTree.set(m[2], m[1]); }
    const checkHistoryBlob = (id, file, buf, pathOnlyInHistory) => {
      if (!buf) { findings.push(unreadable(id)); return; }
      if (pathOnlyInHistory) {
        const rule = checkPath(file, { head: buf.subarray(0, 2).toString(), denyDirs, policy });
        if (rule) add(rule, id);
      }
      // The image readers read a file: an image version is written to a temp file first. History text comes from the diffs.
      const ext = path.extname(file).slice(1).toLowerCase();
      if (!IMAGE_EXT.has(ext)) { checkBytes(id, file, null, () => buf); return; }
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-blob-'));
      try {
        const abs = path.join(tmp, `blob.${ext}`);
        fs.writeFileSync(abs, buf);
        checkBytes(id, file, abs, () => buf);
      } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    };
    // Old file versions are listed while the commits are read, then read together by one `cat-file --batch`.
    const pending = [];
    if (!commits) findings.push(unreadable('history-log'));
    else {
      // Every commit's diff comes from one `diff-tree --stdin`. When that read fails, each commit is read on its own, so the finding names the commit.
      const diffs = dedup ? null : historyDiff(dir, commits.map((c) => c.sha));
      for (const { sha: full, body } of commits) {
        const commit = full.slice(0, 8);
        body.split('\n').forEach((l, i) => scanLine(`commit:${commit}`, i + 1, l));
        // A patch that cannot be read (a missing blob) falls back to the raw list and one patch read per file, so the finding names the file.
        let sections = dedup ? [{ raw: (hist.raw && hist.raw.get(full)) || [], blocks: [] }] : diffs ? diffs.get(full) || [] : commitDiff(dir, full, true); const perFile = !dedup && !sections;
        if (perFile) sections = commitDiff(dir, full, false);
        if (!sections) { findings.push(unreadable(`commit:${commit}`)); continue; }
        for (const { raw } of sections) for (const [metaLine, file] of raw) {
          const meta = metaLine.split(' ');
          if (meta[4][0] === 'D') continue;
          scanLine(`history:${commit}:${file}`, 0, file); nameTexts.push([`history:${commit}:${file}`, file]);
          const hName = nameRule(file); if (hName) add(hName, `history:${commit}:${file}`);
          const mode = meta[1]; const oid = meta[3];
          const key = `${oid}\0${file}`;
          if (mode !== '160000' && mode !== '120000' && !histSeen.has(key) && headTree.get(file) !== oid) {
            histSeen.add(key);
            pending.push([`history:${commit}:${file}`, file, oid, !headTree.has(file)]);
          }
          // What `diff-tree <commit> -- :(literal)<file>` prints: this file's blocks (and any below it as a folder), every parent in order.
          let lines;
          if (dedup) continue;
          if (perFile) {
            const d = git(dir, ['diff-tree', '-p', '-m', '-U0', '--root', '--no-commit-id', '--no-renames', '--no-color', '--no-ext-diff', full, '--', `:(literal)${file}`]);
            if (d.error || d.status !== 0) { findings.push(unreadable(`history:${commit}:${file}`)); continue; }
            lines = d.stdout.split('\n');
          } else lines = sections.flatMap(({ blocks }) => blocks.filter((b) => b.file === file || b.file.startsWith(`${file}/`)).flatMap((b) => b.lines));
          for (const e of diffAdded(lines)) if (e.text !== undefined) scanLine(`history:${commit}:${file}`, e.line, e.text);
        }
      }
    }
    // gitleaks does not read commit messages or tag messages: its rules meet them as plain text.
    const msgTexts = [...(commits || []).map(({ sha, body }) => [`commit:${sha.slice(0, 8)}`, body]), ...tags.filter((t) => !t.unreadable).map((t) => [`tag:${t.oid.slice(0, 8)}`, t.message])];
    if (msgTexts.length) { const tf = textFindings(msgTexts, process.env, extraToml); if (tf.fault) notes.push(tf.fault); else addAll(findings, tf.findings); }
    if (!dedup) {
      const blobs = readBlobs(dir, [...new Set(pending.map((p) => p[2]))]);
      for (const [id, file, oid, pathOnly] of pending) checkHistoryBlob(id, file, blobs.get(oid), pathOnly);
    } else {
      // Blobs are read in batches. A version over 1 MiB that is no image is read by its first bytes (its text came from the changes above).
      const sizes = blobSizes(dir, [...new Set(pending.map((p) => p[2]))]);
      const BIG = 1024 * 1024; const BATCH = 128 * 1024 * 1024; let headOnly = 0;
      const byOid = new Map();
      for (const p of pending) { if (!byOid.has(p[2])) byOid.set(p[2], []); byOid.get(p[2]).push(p); }
      let batch = []; let bytes = 0;
      const drain = () => {
        const blobs = readBlobs(dir, batch);
        for (const o of batch) for (const [id, file, oid, pathOnly] of byOid.get(o)) checkHistoryBlob(id, file, blobs.get(oid), pathOnly);
        batch = []; bytes = 0;
      };
      for (const [oid, list] of byOid) {
        const size = sizes.get(oid);
        const image = list.some((p) => IMAGE_EXT.has(path.extname(p[1]).slice(1).toLowerCase()));
        if (size !== null && size > BIG && !image) {
          const head = blobHead(dir, oid);
          for (const [id, file, , pathOnly] of list) { checkHistoryBlob(id, file, head, pathOnly); headOnly++; }
          continue;
        }
        batch.push(oid); bytes += size || 0;
        if (bytes >= BATCH) drain();
      }
      if (batch.length) drain();
      if (headOnly) notes.push(`history: ${headOnly} file versions over 1 MiB were read by their changes, not as whole files`);
    }
    // Annotated tags travel with the repository: the message goes through the text rules (identity and unreadable tags are in checkIdentities).
    for (const t of tags) if (!t.unreadable) t.message.split('\n').forEach((l, i) => scanLine(`tag:${t.oid.slice(0, 8)}`, i + 1, l));
  } else notes.push('not a git repo: history checks skipped');
  // gitleaks does not read file names: the private list meets them as plain text.
  if (extraToml) { const nf = textFindings(nameTexts, process.env, extraToml); if (nf.fault) notes.push(nf.fault); else addAll(findings, nf.findings); }

  // dedupe, sort, persist the full private record
  const seen = new Set(); const dedupAll = [];
  for (const f of findings) { const k = `${f.rule}\0${f.file}\0${f.line}`; if (!seen.has(k)) { seen.add(k); dedupAll.push(f); } }
  // A doubtful rule (not tagged sure) warns and never fails; a pack the repository turned off is not read.
  const { stop: out, warn: warnings } = splitFindings(dedupAll, repo.packsOff);
  out.sort((a, b) => a.rule.localeCompare(b.rule) || a.file.localeCompare(b.file) || a.line - b.line);
  const record = path.join(outDir, `${runId}-gate.json`);
  fs.writeFileSync(record, JSON.stringify({ target: dir, findings: out, warnings, notes }, null, 2), { mode: 0o600 });
  fs.chmodSync(record, 0o600);
  const head = isGit ? git(dir, ['rev-parse', 'HEAD']) : null;
  const commit = head && head.status === 0 ? head.stdout.trim() : null;
  return { pass: out.length === 0 && !gl.fault, findings: out, warnings, notes, commit, ...(gl.fault ? { fault: gl.fault } : {}) };
}

// One `diff-tree` for the whole commit, raw and (with `patch`) patch together. Per parent (-m) git prints the raw entries
// (`:meta\0path\0`, never quoted), then with `patch` an empty field and that parent's patch, which runs up to the next
// parent's first meta (a meta holds no newline, a patch ends with one). Each raw entry has one patch block, or two with the
// same `diff --git` line (a type change is a delete and an add), so blocks pair with entries in order, never by a parsed path.
// Returns [{ raw: [[meta, path]], blocks: [{ file, lines }] }] per parent, or null when the read fails or does not pair.
const DIFF = ['-r', '-m', '-z', '--root', '--no-renames', '--no-color', '--no-ext-diff'];
const PATCH = ['-p', '--raw', '-U0'];
function commitDiff(dir, sha, patch) {
  const r = git(dir, ['diff-tree', ...DIFF, ...(patch ? PATCH : []), '--no-commit-id', sha]);
  return r.error || r.status !== 0 ? null : parseDiff(r.stdout, patch, false);
}

// The diffs of many commits from one `diff-tree --stdin`, which opens each parent's section with the commit id (`<id>\0`).
// A commit with no change prints nothing. Returns a Map commit id -> sections as commitDiff gives them, or null when the read fails or does not pair.
export function historyDiff(dir, shas) {
  if (!shas.length) return new Map();
  const r = git(dir, ['diff-tree', '--stdin', ...DIFF, ...PATCH], { input: `${shas.join('\n')}\n` });
  const sections = r.error || r.status !== 0 ? null : parseDiff(r.stdout, true, true);
  if (!sections) return null;
  const out = new Map();
  for (const s of sections) { if (!out.has(s.sha)) out.set(s.sha, []); out.get(s.sha).push(s); }
  return out;
}

function parseDiff(stdout, patch, ids) {
  const tok = stdout.split('\0'); const sections = [];
  let head = tok[0]; let i = 1;
  while (head) {
    let sha = null;
    if (ids) { if (!OID.test(head) || i >= tok.length) return null; sha = head; head = tok[i++]; }
    const raw = [];
    while (head.startsWith(':') && i < tok.length) { raw.push([head, tok[i]]); head = tok[i + 1] ?? ''; i += 2; }
    if (!patch) return head === '' && i === tok.length ? [{ raw, blocks: [] }] : null;
    if (head !== '' || i >= tok.length) return null;
    const text = tok[i++]; const cut = text.lastIndexOf('\n') + 1;
    const blocks = []; let prev = null; let e = -1;
    for (const l of text.slice(0, cut).split('\n').slice(0, -1)) {
      if (l.startsWith('diff --git ')) {
        if (l !== prev) e++;
        if (e >= raw.length) return null;
        prev = l; blocks.push({ file: raw[e][1], lines: [] });
      } else if (!blocks.length) return null;
      else blocks.at(-1).lines.push(l);
    }
    if (e !== raw.length - 1) return null;
    sections.push({ sha, raw, blocks });
    head = text.slice(cut);
  }
  return i >= tok.length - 1 ? sections : null;
}
