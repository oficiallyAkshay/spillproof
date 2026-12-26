// The commit-time checks. pre-commit reads the staged changes, commit-msg reads the message. Both use gitleaks with the public rules
// and the private list from the owner's command, fetched at that moment and held in memory (never a file). When the list cannot be
// read in time they warn and let the commit through, because the pre-push check still stops it. In a repository named private
// (settings key privateRepoNames) only the keys of gitleaks are looked for.
import path from 'node:path';
import { git } from './files.mjs';
import { limitMs } from './env.mjs';
import { diffAdded } from './diffscan.mjs';
import { makeTextScanner } from './content.mjs';
import { textFindings, gitleaksFault } from './gitleaks.mjs';
import { readConfigured, privateToml, ownerOfDir } from './privaterules.mjs';

// The list is read afresh at each commit and held in memory only. A list from GitHub or 1Password takes a few seconds, so the wait is long
// enough for it; a longer wait than this lets the commit through with a warning, and the push check reads the list again.
export const COMMIT_LIST_WAIT_MS = 8000;

const repoNameOf = (dir) => { const r = git(dir, ['remote', 'get-url', 'origin']); return r.status === 0 ? path.basename(r.stdout.trim().replace(/\.git$/, '')).toLowerCase() : ''; };

// The text rules of the push check that are no gitleaks rule (a dated remark, a ticket id, a private repository's name): the author
// hears of them here, with file and line, and not only when the push is refused.
function classFindings(texts, opts) {
  const scan = makeTextScanner({ contacts: { publicContacts: opts.publicContacts || [], fakeAllow: opts.fakeAllow || [] }, classes: { ticketTeams: opts.ticketTeams, privateRepoNames: opts.privateRepoNames } });
  return texts.flatMap(([label, text, at]) => text.split('\n').flatMap((l, i) => scan(l, label.replace(/^staged:/, '')).map((rule) => ({ rule, file: label, line: at?.[i] ?? i + 1 }))));
}

// { code, lines }: code 1 refuses, 0 lets the commit through. `texts` is [[label, text, line numbers]].
function judge({ dir, texts, opts = {}, env = process.env }) {
  const say = []; if (!texts.length) return { code: 0, lines: say, findings: [], places: [] };
  const priv = (opts.privateRepoNames || []).map((n) => n.toLowerCase()).includes(repoNameOf(dir));
  const command = opts.privateListCommand || env.SPILLPROOF_PRIVATE_LIST_COMMAND || '';
  let extraToml;
  if (!priv && (command || opts.privateSources?.length || opts.privateLines?.length)) {
    const l = readConfigured({ command, sources: opts.privateSources, lines: opts.privateLines }, env, limitMs('SPILLPROOF_COMMIT_LIST_WAIT_MS', COMMIT_LIST_WAIT_MS, env));
    if (l.fault) say.push('warning: the private list could not be read in time: the push check will still read it'); else extraToml = privateToml(l.lines, opts.owner || ownerOfDir(dir));
  } else if (!priv) say.push('warning: no private list is set: the push check reads the public rules only');
  const own = priv ? [] : classFindings(texts, opts);
  for (const f of own) say.push(`${f.rule} ${f.file}:${f.line}`);
  const end = (found) => { const all = [...own, ...found]; return { code: all.length ? 1 : 0, lines: all.length ? [...say, `FAIL (${all.length} finding${all.length === 1 ? '' : 's'})`] : say, findings: all }; };
  const tool = gitleaksFault(); if (tool) { say.push(`warning: ${tool.split('.')[0]}: the push check will still run`); return end([]); }
  const r = textFindings(texts, env, extraToml, priv ? 'keys' : undefined);
  if (r.fault) { say.push('warning: gitleaks failed: the push check will still run'); return end([]); }
  for (const f of r.findings) say.push(`${f.rule} ${f.file}`);
  return { ...end(r.findings), places: texts.map((t) => t[0]), checked: true };
}

// The lines a diff adds, by file: [[text, line]]. null when the diff cannot be read.
function added(dir, ...against) {
  const d = git(dir, ['diff', '--cached', '-U0', '--no-color', '--no-ext-diff', '--no-renames', ...against]);
  if (d.status !== 0) return null;
  const by = new Map();
  for (const e of diffAdded(d.stdout.split('\n'))) { if (!by.has(e.file)) by.set(e.file, []); if (e.text !== undefined) by.get(e.file).push([e.text, e.line]); }
  return by;
}

// The staged changes: each file's added lines, as one text for each file. In a merge only the lines the other side lacks too are the
// author's: the rest came in with that side. -> { texts: [[label, text, line numbers]] } or { fault }.
export function stagedTexts(dir) {
  const fault = { fault: 'warning: the staged changes could not be read: the push check will still run' };
  const by = added(dir); if (!by) return fault;
  if (git(dir, ['rev-parse', '-q', '--verify', 'MERGE_HEAD']).status === 0) {
    const other = added(dir, 'MERGE_HEAD'); if (!other) return fault;
    for (const [f, rows] of by) { const theirs = new Set((other.get(f) || []).map(([t]) => t)); by.set(f, rows.filter(([t]) => theirs.has(t))); }
  }
  return { texts: [...by].filter(([f, t]) => f !== '/dev/null' && t.length).map(([f, t]) => [`staged:${f}`, t.map((x) => x[0]).join('\n'), t.map((x) => x[1])]) };
}

export function runPreCommit({ dir, opts, env, staged = stagedTexts(dir) }) {
  if (staged.fault) return { code: 0, lines: [staged.fault] };
  return judge({ dir, texts: staged.texts, opts, env });
}

export function runCommitMsg({ dir, file, opts, env, read }) {
  let text; try { text = read(file); } catch { return { code: 0, lines: ['warning: the commit message could not be read'] }; }
  return judge({ dir, texts: [['commit-message', text]], opts, env });
}
