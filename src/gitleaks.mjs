// gitleaks pass over working tree and full history. Always --redact; the raw (redacted)
// reports go to a mode-600 file and only rule id, file and line leave this module.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { cleanEnv, findTool, findNonExecutable } from './env.mjs';

// SPILLPROOF_GITLEAKS, else the first `gitleaks` on PATH, else the usual install folders.
const FOUND = findTool('gitleaks', ['/usr/local/bin/gitleaks', '/opt/homebrew/bin/gitleaks', '/usr/bin/gitleaks']) || 'gitleaks (not found on PATH)';
// The session hook passes its own environment to textFindings, which names the program for that call only.
let NAMED = process.env.SPILLPROOF_GITLEAKS;
export const GITLEAKS = NAMED || FOUND;
const bin = () => NAMED || FOUND;

// The default rules, plus one reviewed allowance: a PostHog project key (phc_) is public by design (an app or a page ships it to every user;
// it can only send events). A PostHog personal key (phx_) and every other secret still fire.
const GITLEAKS_CONFIG = "[extend]\nuseDefault = true\n\n[[allowlists]]\ndescription = \"PostHog project keys are public\"\nregexes = ['''^phc_[A-Za-z0-9]{32,}$''']\n\n[[allowlists]]\ndescription = \"a value that is plainly fake\"\ntargetRules = ['generic-api-key']\nregexes = ['''(?i)(?:fake|dummy|example|placeholder|changeme|not-?a-?(?:real-?)?(?:key|secret))''', '''^(?:x{8,}|0{8,}|a{8,})$''']\n";

function pass({ dir, noGit, reportFile, cfg, ign, logOpts }) {
  fs.writeFileSync(reportFile, '', { mode: 0o600 }); fs.chmodSync(reportFile, 0o600);
  const args = ['detect', '--source', dir, '--redact', '--no-banner', '--log-level', 'error', '--exit-code', '0', '--ignore-gitleaks-allow',
    '--config', cfg, '--gitleaks-ignore-path', ign, '--report-format', 'json', '--report-path', reportFile];
  if (noGit) args.push('--no-git');
  if (logOpts) args.push('--log-opts', logOpts);
  const r = spawnSync('/bin/sh', ['-c', 'umask 077; exec "$0" "$@"', bin(), ...args], { env: cleanEnv(), encoding: 'utf8', stdio: ['ignore', 'ignore', 'pipe'] });
  const why = String(r.stderr || '').split('\n').map((l) => l.trim()).find(Boolean);
  const said = why ? `: ${why.slice(0, 200)}` : '';
  try { fs.chmodSync(reportFile, 0o600); } catch { /* absent */ }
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
const failedFault = (why) => `gitleaks at ${bin()} failed to run (${why}); reinstall it or point SPILLPROOF_GITLEAKS at a working gitleaks, then run again.`;

// The fault of a gitleaks that is missing or cannot run, or null.
export const gitleaksFault = () => toolFault();

// One pass over the commits a revision expression names (`<tips> --not <excluded>`), for a push. Same result shape as runGitleaks.
export function runGitleaksRange({ dir, logOpts, findingsDir, runId }) {
  const early = toolFault();
  if (early) return { findings: [], raw: {}, fault: early };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-'));
  try {
    const cfg = path.join(tmp, 'gitleaks.toml'); fs.writeFileSync(cfg, GITLEAKS_CONFIG);
    const ign = path.join(tmp, 'ignore'); fs.mkdirSync(ign);
    const reportFile = path.join(findingsDir, `${runId}-gitleaks-push.json`);
    const res = pass({ dir, noGit: false, reportFile, cfg, ign, logOpts });
    if (res.error) return { findings: [], raw: {}, fault: failedFault(res.error) };
    return { raw: { push: reportFile }, findings: res.entries.map((e) => ({ rule: String(e.RuleID), file: `history:${String(e.Commit || '').slice(0, 8)}:${e.File}`, line: Number(e.StartLine) || 0 })) };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

// Returns { findings, raw, fault? } ; raw only goes into the private findings file.
export function runGitleaks({ dir, isGit, findingsDir, runId }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-'));
  const cfg = path.join(tmp, 'gitleaks.toml'); fs.writeFileSync(cfg, GITLEAKS_CONFIG);
  const ign = path.join(tmp, 'ignore'); fs.mkdirSync(ign);
  const findings = []; const raw = {};
  const early = toolFault();
  if (early) { fs.rmSync(tmp, { recursive: true, force: true }); return { findings: [], raw, fault: early }; }
  const passes = [{ name: 'tree', noGit: true }, ...(isGit ? [{ name: 'history', noGit: false }] : [])];
  for (const p of passes) {
    const reportFile = path.join(findingsDir, `${runId}-gitleaks-${p.name}.json`);
    const res = pass({ dir, noGit: p.noGit, reportFile, cfg, ign });
    if (res.error) { fs.rmSync(tmp, { recursive: true, force: true }); return { findings: [], raw, fault: failedFault(res.error) }; }
    raw[p.name] = reportFile;
    for (const e of res.entries) {
      const file = p.name === 'history' ? `history:${String(e.Commit || '').slice(0, 8)}:${e.File}` : String(e.File).replace(`${dir}/`, '');
      findings.push({ rule: String(e.RuleID), file, line: Number(e.StartLine) || 0 });
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  return { findings, raw };
}

// The key rules over plain text about to be published (a pull request text, a comment, a commit message): the same
// gitleaks run and config as a push, one file for each text. `texts` is [[label, text]]; `env` may name SPILLPROOF_GITLEAKS.
// Returns { findings: [{ rule, file, line }] } or { fault }. Only the rule, the label and the line leave: the report is redacted and removed.
export function textFindings(texts, env = process.env) {
  const saved = NAMED; NAMED = env.SPILLPROOF_GITLEAKS;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-'));
  try {
    const early = toolFault();
    if (early) return { fault: early };
    const cfg = path.join(tmp, 'gitleaks.toml'); fs.writeFileSync(cfg, GITLEAKS_CONFIG);
    const ign = path.join(tmp, 'ignore'); fs.mkdirSync(ign);
    const src = path.join(tmp, 'src'); fs.mkdirSync(src);
    texts.forEach(([, t], i) => fs.writeFileSync(path.join(src, `t${i}`), String(t ?? '')));
    const res = pass({ dir: src, noGit: true, reportFile: path.join(tmp, 'report.json'), cfg, ign });
    if (res.error) return { fault: failedFault(res.error) };
    return { findings: res.entries.map((e) => ({ rule: String(e.RuleID), file: texts[Number(/t(\d+)$/.exec(String(e.File))?.[1])]?.[0] ?? 'text', line: Number(e.StartLine) || 0 })) };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); NAMED = saved; }
}
