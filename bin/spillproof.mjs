#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseCli, usageFail } from '../src/cli.mjs';
import { runGate } from '../src/gate.mjs';
import { hasPlants, PLANTS_MODULE } from '../src/selfcheck.mjs';
import { plantedLeakCheck } from '../src/plantcheck.mjs';
import { runDiff } from '../src/diffscan.mjs';
import { installHook } from '../src/hookinstall.mjs';
import { settingsFault } from '../src/settings.mjs';
import { runPush, pushReport, loadPushConfig, readHead } from '../src/push.mjs';
import { approveRead, showRead } from '../src/reading.mjs';
import { ASK, exampleText, readChoice, setChoice, blockedBy, maybeSendDaily, maybeSendInstalled } from '../src/metrics.mjs';

const NAME = 'spillproof';
const VAR = NAME.toUpperCase();
const USAGE = `usage: ${NAME} <path> [--config file.json] [--json | --report] [--allow-no-wordlist] [--package] | --diff <file|-> [--config file.json] [--json] | --push [repo] [--remote name] [--url url] [--config file.json] | --ci [--base sha] [--head sha] [repo] | --read-commit [repo] [--config file.json] | --show-read <id> | --approve-read <id> | --metrics on|off|ask|show|status | --install-hook [repo] | --selfcheck`;
const { values: flags, positionals } = parseCli(NAME, USAGE, {
    allowPositionals: true,
    options: { help: { type: 'boolean', short: 'h' }, config: { type: 'string' }, json: { type: 'boolean' }, report: { type: 'boolean' }, 'allow-no-wordlist': { type: 'boolean' }, package: { type: 'boolean' }, selfcheck: { type: 'boolean' }, diff: { type: 'string' }, 'install-hook': { type: 'boolean' }, push: { type: 'boolean' }, ci: { type: 'boolean' }, base: { type: 'string' }, head: { type: 'string' }, wordlist: { type: 'string' }, hashes: { type: 'string' }, 'read-commit': { type: 'boolean' }, 'show-read': { type: 'string' }, metrics: { type: 'string' }, 'approve-read': { type: 'string' }, remote: { type: 'string' }, url: { type: 'string' } },
});
// Anonymous totals: off unless a person says yes; a command that ends starts at most one daily send, in the background.
process.on('exit', () => { if (flags.metrics === undefined) maybeSendDaily(); });
function askMetrics() {
  console.log(ASK + exampleText());
  if (!process.stdin.isTTY) { console.log('no answer: it stays off'); return; }
  process.stdout.write('Send them? [y/N] ');
  const b = Buffer.alloc(64); let n = 0; try { n = fs.readSync(0, b, 0, 64, null); } catch { /* no answer */ }
  const a = b.toString('utf8', 0, n).trim().toLowerCase();
  if (a === 'y' || a === 'yes') { setChoice('on'); maybeSendInstalled(); console.log('on'); } else if (a === 'n' || a === 'no') { setChoice('off'); console.log('off'); } else console.log('no answer: it stays off');
}
if (flags.metrics !== undefined) {
  const m = flags.metrics;
  if (m === 'on') { setChoice('on'); maybeSendInstalled(); console.log('metrics: on'); }
  else if (m === 'off') { setChoice('off'); console.log('metrics: off, nothing is sent'); }
  else if (m === 'ask') { if (readChoice().choice) console.log(`metrics: already ${readChoice().choice}`); else askMetrics(); }
  else if (m === 'show') console.log(ASK + exampleText());
  else if (m === 'status') console.log(`metrics: ${blockedBy() ? `sends nothing (${blockedBy()})` : 'on'}`);
  else usageFail(NAME, '--metrics takes on, off, ask, show or status', USAGE);
  process.exit(0);
}
if (flags.help) { console.log(USAGE); process.exit(0); }
if (flags.json && flags.report) usageFail(NAME, 'use --json or --report, not both', USAGE);
// --ci screens the commits a pull request or a push adds (head, not base) by the general rules only. It takes no private list,
// no hashes and no settings file, and refuses to start when it is given one, by flag or by environment.
if (flags.ci) {
  const given = ['config', 'wordlist', 'hashes'].filter((o) => flags[o] !== undefined).map((o) => `--${o}`);
  const envGiven = ['SPILLPROOF_WORDLIST', 'SPILLPROOF_HOME', 'SPILLPROOF_PRIVATE_LIST', 'SPILLPROOF_CONFIG'].filter((v) => process.env[v]);
  if (given.length || envGiven.length) usageFail(NAME, '--ci uses the general rules only and takes no private list, hashes or settings file', USAGE);
  const sha = /^[0-9a-f]{40}([0-9a-f]{24})?$/; const zero = /^0+$/;
  const base = flags.base && !zero.test(flags.base) ? flags.base : '';
  if (base && !sha.test(base)) usageFail(NAME, '--base must be a full commit id', USAGE);
  const repo = path.resolve(positionals[0] || '.');
  const say = (l) => console.error(`${NAME} ci: ${l}`);
  const headRef = flags.head || 'HEAD';
  const res = runPush({ dir: repo, lines: `${headRef} ${headRef} refs/heads/ci ${base || '0'.repeat(40)}\n`, opts: { ci: { base }, findingsDir: fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-ci-')) } });
  delete res.record;
  for (const l of pushReport(res)) say(l);
  process.exit(res.pass ? 0 : 1);
}
// --push reads the lines git gives a pre-push hook on standard input and screens only the commits the remote lacks.
if (flags.push) {
  const repo = path.resolve(positionals[0] || '.');
  const say = (l) => console.error(`${NAME} pre-push: ${l}`);
  const cfg = loadPushConfig(flags.config);
  if (cfg.fault) { say(`refused: ${cfg.fault}`); process.exit(1); }
  if (cfg.note) say(cfg.note);
  let lines = '';
  try { lines = fs.readFileSync(0, 'utf8'); } catch { /* nothing to push */ }
  const res = runPush({ dir: repo, lines, remote: flags.remote || '', url: flags.url || '', opts: cfg.opts });
  for (const l of pushReport(res)) say(l);
  process.exit(res.pass ? 0 : 1);
}
// The reading step: --read-commit is the post-commit hook (silent, never stops a commit); the two others work on a held text.
if (flags['read-commit']) {
  const cfg = loadPushConfig(flags.config);
  try { if (!cfg.fault) readHead({ dir: path.resolve(positionals[0] || '.'), opts: cfg.opts }); } catch { /* the push reads it again */ }
  process.exit(0);
}
if (flags['show-read'] !== undefined || flags['approve-read'] !== undefined) {
  const r = flags['show-read'] !== undefined ? showRead(flags['show-read']) : approveRead(flags['approve-read']);
  if (!r.ok) usageFail(NAME, r.message, USAGE);
  console.log(r.message);
  process.exit(0);
}
if (flags['install-hook']) {
  const r = installHook(positionals[0] || '.');
  if (!r.ok) usageFail(NAME, r.message, USAGE);
  console.log(`${NAME}: ${r.message}`);
  if (!readChoice().choice && process.stdin.isTTY) askMetrics();
  process.exit(0);
}
if (flags.selfcheck) {
  if (!hasPlants()) { console.log('selfcheck: this package ships no planted leaks, so there is nothing to check; run it in a source checkout'); process.exit(0); }
  const { plantRoot } = await import(pathToFileURL(PLANTS_MODULE).href);
  const planted = plantedLeakCheck({ plants: plantRoot() });
  for (const p of planted.problems) console.log(`planted-leak ${p}`);
  for (const f of planted.faults) console.log(`selfcheck: tool fault: ${f}`);
  const missed = planted.problems.length > 0;
  const ok = !missed && planted.faults.length === 0;
  if (ok) console.log(`${planted.fixtures} planted leaks, ${planted.distinctRules} distinct rules, all caught`);
  console.log(ok ? 'PASS' : 'FAIL');
  process.exit(ok ? 0 : missed ? 1 : 2);
}
let opts = {};
if (flags.config) {
  try { opts = JSON.parse(fs.readFileSync(flags.config, 'utf8')); } catch (e) { usageFail(NAME, `could not read the --config file: ${e.code === 'ENOENT' ? 'no such file' : e.message.split('\n')[0]}`, USAGE); }
  const fault = settingsFault(opts, '--config'); if (fault) usageFail(NAME, fault, USAGE);
  // wordlistSettings (the list builder's settings file) names the private list and its sources; read from the config file's folder.
  for (const k of ['wordlistSettings', 'patternFile', 'titleList']) if (typeof opts[k] === 'string') opts[k] = path.resolve(path.dirname(flags.config), opts[k]);
}
if (flags['allow-no-wordlist']) opts.allowNoWordlist = true;
if (flags.package) opts.packageMode = true;
const json = flags.json;
const report = flags.report;
const target = positionals[0];
if (!target && flags.diff === undefined) usageFail(NAME, 'no folder given', USAGE);
// --diff screens added lines against the private list and takes only --config and --json: any other option or a path is a usage fault.
if (flags.diff !== undefined) {
  const extra = ['report', 'allow-no-wordlist', 'package'].filter((o) => flags[o]).map((o) => `--${o}`);
  if (extra.length) usageFail(NAME, `--diff does not take ${extra.join(' or ')}`, USAGE);
  if (target) usageFail(NAME, '--diff does not take a path to scan', USAGE);
}
// A target that is not a folder is a usage fault, not a leak: exit 2, so a caller never reads it as a finding.
if (flags.diff === undefined && !(fs.existsSync(target) && fs.statSync(target).isDirectory())) usageFail(NAME, `no folder at ${target}`, USAGE);
// --diff screens only the added lines of a unified diff (a file, or - for standard input), always against the private word list.
let diffText;
if (flags.diff !== undefined) {
  try { diffText = fs.readFileSync(flags.diff === '-' ? 0 : flags.diff, 'utf8'); } catch (e) {
    const why = { ENOENT: `no diff file at ${flags.diff}`, EISDIR: `${flags.diff} is a folder, not a diff file`, EACCES: `cannot read the diff file ${flags.diff}`, EPERM: `cannot read the diff file ${flags.diff}` }[e.code] || `cannot read the diff at ${flags.diff} (${e.code || 'error'})`;
    usageFail(NAME, why, USAGE);
  }
}
const res = flags.diff !== undefined ? runDiff(diffText, { patternFile: opts.patternFile, wordlistSettings: opts.wordlistSettings, classes: { titleList: opts.titleList, ticketTeams: opts.ticketTeams, privateRepoNames: opts.privateRepoNames } }) : runGate(target, opts);
// A tool fault (gitleaks missing) is not a finding: its line goes to standard error, and the findings found anyway are still
// reported. Exit 1 when there are findings, 2 when the fault is the only problem.
if (res.fault) console.error(`${NAME}: tool fault: ${res.fault}`);
// Notes say which checks were skipped or limited. A release workflow and the pre-push hook read --report's
// standard output as one JSON object, so there the notes go to standard error.
// A missing word list names the fix: the variables that point to a list, and the flag that skips the word check.
// The note names no path and no word.
if (res.findings.some((f) => f.rule === 'wordlist-missing')) res.notes.push(`no private word list: set ${VAR}_WORDLIST to the list file or ${VAR}_HOME to its folder, build one with spillproof-wordlist${flags.diff === undefined ? ', or pass --allow-no-wordlist to skip the word check' : ''}`);
const notes = res.notes.map((n) => `note: ${n}`);
if (report) { for (const n of notes) console.error(n); console.log(JSON.stringify({ result: res.pass ? 'pass' : 'fail', commit: res.commit || null, findings: res.findings.length, ...(res.fault ? { fault: res.fault } : {}) })); }
else if (json) console.log(JSON.stringify({ pass: res.pass, findings: res.findings, notes: res.notes, commit: res.commit || null, ...(res.fault ? { fault: res.fault } : {}) }));
else { for (const f of res.findings) console.log(`${f.rule} ${f.file}:${f.line}`); for (const n of notes) console.log(n); if (res.pass) console.log('PASS'); else if (res.findings.length > 0) console.log(`FAIL (${res.findings.length} finding${res.findings.length === 1 ? '' : 's'})`); }
process.exit(res.pass ? 0 : res.findings.length > 0 ? 1 : 2);
