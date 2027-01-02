// gitleaks pass over working tree and full history. Always --redact; the (redacted) report goes to a mode-600 file that is
// read and then removed, and only rule id, file and line leave this module: no report file stays on disk.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { cleanEnv, findTool, findNonExecutable, limitMs, waitLeft, SCAN_WAIT_MS } from './env.mjs';
import { ROOT } from './selfcheck.mjs';

// SPILLPROOF_GITLEAKS, else the first `gitleaks` on PATH, else the usual install folders.
const FOUND = findTool('gitleaks', ['/usr/local/bin/gitleaks', '/opt/homebrew/bin/gitleaks', '/usr/bin/gitleaks']) || 'gitleaks (not found on PATH)';
// The session hook passes its own environment to textFindings, which names the program for that call only.
let NAMED = process.env.SPILLPROOF_GITLEAKS;
export const GITLEAKS = NAMED || FOUND;
const bin = () => NAMED || FOUND;

// The rules: gitleaks' own plus rules/public.toml (private addresses, hosts, home paths, personal emails, and two reviewed allowances).
const PUBLIC_RULES = path.join(ROOT, 'rules', 'public.toml');

// With `extraToml` (the private rule) the whole config goes to gitleaks in GITLEAKS_CONFIG_TOML: in memory, never in a file, and no
// message of gitleaks is repeated, since it could quote an entry.

function pass({ dir, noGit, reportFile, ign, logOpts, extraToml, keysOnly, rules = PUBLIC_RULES, limit }) {
  fs.writeFileSync(reportFile, '', { mode: 0o600 }); fs.chmodSync(reportFile, 0o600);
  const args = ['detect', '--source', dir, '--redact', '--no-banner', '--log-level', 'error', '--exit-code', '0', '--ignore-gitleaks-allow',
    ...(extraToml || keysOnly ? [] : ['--config', rules]), '--gitleaks-ignore-path', ign, '--report-format', 'json', '--report-path', reportFile];
  if (noGit) args.push('--no-git');
  if (logOpts) args.push('--log-opts', logOpts);
  limit = limit || process.env.SPILLPROOF_LIMIT === '1';
  // An audit runs gitleaks on at most 2 cores and at the lowest priority, so the machine stays usable.
  const base = keysOnly ? cleanEnv() : extraToml ? { ...cleanEnv(), GITLEAKS_CONFIG_TOML: fs.readFileSync(PUBLIC_RULES, 'utf8') + extraToml } : cleanEnv();
  const r = spawnSync('/bin/sh', ['-c', limit ? 'umask 077; exec nice -n 19 "$0" "$@"' : 'umask 077; exec "$0" "$@"', bin(), ...args], { env: limit ? { ...base, GOMAXPROCS: '2' } : base, encoding: 'utf8', stdio: ['ignore', 'ignore', 'pipe'], timeout: waitLeft(limitMs('SPILLPROOF_GITLEAKS_TIMEOUT_MS', SCAN_WAIT_MS)), killSignal: 'SIGKILL' });
  const why = extraToml ? '' : String(r.stderr || '').split('\n').map((l) => l.trim()).find(Boolean);
  const said = why ? `: ${why.slice(0, 200)}` : '';
  try { fs.chmodSync(reportFile, 0o600); } catch { /* absent */ }
  try { return readReport(r, reportFile, said); } finally { fs.rmSync(reportFile, { force: true }); }
}

function readReport(r, reportFile, said) {
  if (r.error && r.error.code === 'ETIMEDOUT') return { error: 'it did not finish in time', entries: [] };
  if (r.status !== 0) return { error: r.signal ? `killed by ${r.signal}${said}` : `exit status ${r.status}${said}`, entries: [] };
  let entries = [];
  try { const t = fs.readFileSync(reportFile, 'utf8').trim(); entries = t ? JSON.parse(t) : []; } catch { return { error: 'its report could not be read', entries: [] }; }
  return { error: null, entries };
}

// A missing gitleaks is a tool fault (named fix, no finding), never a finding at a file.
// With SPILLPROOF_GITLEAKS set, the fault names that path (and says unset it or fix it), not "or set SPILLPROOF_GITLEAKS".
const missingFault = () => NAMED
  ? `gitleaks not found at ${NAMED} (the path SPILLPROOF_GITLEAKS names). Correct that path, or unset SPILLPROOF_GITLEAKS to use the gitleaks on PATH, then run again.`
  : 'gitleaks is not installed or not on PATH. Install it (for example `brew install gitleaks`, or download a release from https://github.com/gitleaks/gitleaks/releases), or set SPILLPROOF_GITLEAKS to its path, then run again.';

const notExecutableFault = (p) => `gitleaks found at ${p} but not executable: chmod +x it, then run again.`;
const folderFault = 'SPILLPROOF_GITLEAKS names a folder, not gitleaks: point it at the gitleaks program.';

// Resolve the gitleaks path once (a non-executable one on PATH counts as found), then check it: a folder, then the execute bit.
function toolFault() {
  const exe = fs.existsSync(bin()) ? bin() : (NAMED ? null : findNonExecutable('gitleaks'));
  if (!exe) return missingFault();
  if (fs.statSync(exe).isDirectory()) return folderFault;
  try { fs.accessSync(exe, fs.constants.X_OK); } catch (e) { if (e.code === 'EACCES') return notExecutableFault(exe); }
  return null;
}

// A gitleaks that is present but fails (crash, wrong architecture, not executable, a folder) is a tool fault too.
const failedFault = (why) => `gitleaks at ${bin()} failed to run (${why}); install a current gitleaks (an old one fails on options it does not know) or point SPILLPROOF_GITLEAKS at a working gitleaks, then run again.`;

// The fault of a gitleaks that is missing or cannot run, or null.
export const gitleaksFault = () => toolFault();

// One pass over the commits a revision expression names (`<tips> --not <excluded>`), for a push. Same result shape as runGitleaks.
export function runGitleaksRange({ dir, logOpts, findingsDir, runId, extraToml, rules }) {
  const early = toolFault();
  if (early) return { findings: [], fault: early };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-'));
  try {
    const ign = path.join(tmp, 'ignore'); fs.mkdirSync(ign);
    const reportFile = path.join(findingsDir, `${runId}-gitleaks-push.json`);
    const res = pass({ dir, noGit: false, reportFile, ign, extraToml, logOpts, rules: rules || PUBLIC_RULES });
    if (res.error) return { findings: [], fault: failedFault(res.error) };
    return { findings: res.entries.map((e) => ({ rule: String(e.RuleID), file: `history:${String(e.Commit || '').slice(0, 8)}:${e.File}`, line: Number(e.StartLine) || 0 })) };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

// Returns { findings, fault? }.
export function runGitleaks({ dir, isGit, findingsDir, runId, extraToml, limit, history }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-'));
  const ign = path.join(tmp, 'ignore'); fs.mkdirSync(ign);
  const findings = [];
  const early = toolFault();
  if (early) { fs.rmSync(tmp, { recursive: true, force: true }); return { findings: [], fault: early }; }
  // With `history` (the history read once, as a folder of distinct added lines) gitleaks reads that folder instead of every patch.
  const passes = [{ name: 'tree', noGit: true }, ...(isGit && history ? (history.dir ? [{ name: 'history', noGit: true, dir: history.dir }] : []) : isGit ? [{ name: 'history', noGit: false }] : [])];
  for (const p of passes) {
    const reportFile = path.join(findingsDir, `${runId}-gitleaks-${p.name}.json`);
    // -m: a merge's own changes (text added only by a conflict resolution) are read too.
    const res = pass({ dir: p.dir || dir, noGit: p.noGit, reportFile, ign, extraToml, logOpts: p.noGit ? undefined : '--all -m', limit });
    if (res.error) { fs.rmSync(tmp, { recursive: true, force: true }); return { findings: [], fault: failedFault(res.error) }; }
    for (const e of res.entries) {
      const file = p.name === 'history' ? (history ? (history.labels.get(path.relative(history.dir, String(e.File)).split(path.sep)[0]) || 'history') : `history:${String(e.Commit || '').slice(0, 8)}:${e.File}`) : String(e.File).replace(`${dir}/`, '');
      findings.push({ rule: String(e.RuleID), file, line: Number(e.StartLine) || 0 });
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  return { findings };
}

// The key rules over plain text about to be published (a pull request text, a comment, a commit message): the same
// gitleaks run and config as a push, one file for each text. `texts` is [[label, text]]; `env` may name SPILLPROOF_GITLEAKS.
// Returns { findings: [{ rule, file, line }] } or { fault }. Only the rule, the label and the line leave: the report is redacted and removed.
export function textFindings(texts, env = process.env, extraToml, mode) {
  const r = textFindingsAt(texts, env, extraToml, mode);
  return r.fault ? { fault: r.fault } : { findings: r.findings.map(({ rule, file, line }) => ({ rule, file, line })) };
}

// The same run, and each finding also says which text it came from (`at`, the place in `texts`): a caller that reads several groups
// of texts in one gitleaks start tells them apart by it, and starts gitleaks once, not once for each group.
export function textFindingsAt(texts, env = process.env, extraToml, mode) {
  const saved = NAMED; NAMED = env.SPILLPROOF_GITLEAKS;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-'));
  try {
    const early = toolFault();
    if (early) return { fault: early };
    const ign = path.join(tmp, 'ignore'); fs.mkdirSync(ign);
    const src = path.join(tmp, 'src'); fs.mkdirSync(src);
    // A text may carry a third part, a code extension: the file is then named with it, so a rule that treats code files apart reads it as code.
    texts.forEach(([, t, ext], i) => fs.writeFileSync(path.join(src, `t${i}${/^\.[a-z]{1,5}$/.test(ext || '') ? ext : ''}`), String(t ?? '')));
    const res = pass({ dir: src, noGit: true, reportFile: path.join(tmp, 'report.json'), ign, extraToml, keysOnly: mode === 'keys' });
    if (res.error) return { fault: failedFault(res.error) };
    return { findings: res.entries.map((e) => { const at = Number(/t(\d+)(?:\.[a-z]+)?$/.exec(String(e.File))?.[1]); return { rule: String(e.RuleID), file: texts[at]?.[0] ?? 'text', line: Number(e.StartLine) || 0, at }; }) };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); NAMED = saved; }
}
