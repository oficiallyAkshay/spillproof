#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { OID } from '../src/oid.mjs';
import { parseCli, usageFail } from '../src/cli.mjs';
import { runGate } from '../src/gate.mjs';
import { hasPlants, PLANTS_MODULE } from '../src/selfcheck.mjs';
import { plantedLeakCheck } from '../src/plantcheck.mjs';
import { runDiff } from '../src/diffscan.mjs';
import { installHook } from '../src/hookinstall.mjs';
import { settingsFault } from '../src/settings.mjs';
import { packsMarkdown, messageOf } from '../src/packs.mjs';
import { setDeadline, DEADLINE_MS } from '../src/env.mjs';
import { runPush, startAskRemote, pushReport, loadPushConfig } from '../src/push.mjs';
import { setup } from '../src/setup.mjs';
import { parseSourceSpec } from '../src/privatesources.mjs';
import { setupConfigRepo, readConfigRepo, withDefaultList, ghRunner, tailnetName, startConfigRead } from '../src/configrepo.mjs';
import { fileURLToPath } from 'node:url';
import { onPublic, adminGh, makePrivate } from '../src/onpublic.mjs';
import { runAll, listRepositories, childRunner, reportPath, exitOf, DEFAULT_AT_ONCE } from '../src/auditall.mjs';
import { runAudit, auditLines, parseTarget, defaultGh, defaultClone, defaultFetchBytes } from '../src/audit.mjs';
import { runPreCommit, runCommitMsg, stagedTexts } from '../src/precommit.mjs';
import { recordActivity } from '../src/activity.mjs';
import { runEngine } from '../src/engine.mjs';
import { askAtSetup, setMetrics, sendLater, blocked, reportFault, GUIDE_URL } from '../src/metrics.mjs';

const NAME = 'spillproof';
const CLI = fileURLToPath(import.meta.url);
const VAR = NAME.toUpperCase();
// A crash is reported as a cause class and a place only, and only after a yes to anonymous numbers.
process.on('uncaughtExceptionMonitor', () => reportFault('internal', 'cli:crash'));
const USAGE = `usage: ${NAME} <path> [--config file.json] [--json | --report] [--allow-no-wordlist] [--package] | --diff <file|-> [--config file.json] [--json] | --push [repo] [--remote name] [--url url] [--config file.json] | --ci [--base sha] [--head sha] [--rules public.toml] [repo] | --on-public <owner/name> | --install-hook [repo] | --setup [owner] [--private-list-command cmd] [--private-source spec]... | --config-list <owner> | --pre-commit [repo] | --commit-msg <file> [--repo dir] | --audit [path|owner/name|url] [--resume] [--json] | --audit-all [owner | names or folders...] [--at-once n] [--forks] [--archived] | --before-public [path|owner/name|url] | --packs | --selfcheck | --engine <status|repositories|runs|rules|report|actions> [--from t] [--to t] [--page-size n] [--cursor c] [--action start|stop|join --key k] | --metrics on|off`;
const { values: flags, positionals } = parseCli(NAME, USAGE, {
    allowPositionals: true,
    options: { help: { type: 'boolean', short: 'h' }, config: { type: 'string' }, json: { type: 'boolean' }, report: { type: 'boolean' }, 'allow-no-wordlist': { type: 'boolean' }, package: { type: 'boolean' }, selfcheck: { type: 'boolean' }, packs: { type: 'boolean' }, diff: { type: 'string' }, 'install-hook': { type: 'boolean' }, push: { type: 'boolean' }, ci: { type: 'boolean' }, base: { type: 'string' }, head: { type: 'string' }, wordlist: { type: 'string' }, hashes: { type: 'string' }, remote: { type: 'string' }, url: { type: 'string' }, setup: { type: 'boolean' }, 'private-list-command': { type: 'string' }, 'private-source': { type: 'string', multiple: true }, 'pre-commit': { type: 'boolean' }, 'commit-msg': { type: 'string' }, repo: { type: 'string' }, audit: { type: 'boolean' }, 'audit-all': { type: 'boolean' }, 'at-once': { type: 'string' }, forks: { type: 'boolean' }, archived: { type: 'boolean' }, 'before-public': { type: 'boolean' }, resume: { type: 'boolean' }, rules: { type: 'string' }, 'config-list': { type: 'string' }, 'on-public': { type: 'boolean' }, engine: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' }, 'page-size': { type: 'string' }, cursor: { type: 'string' }, action: { type: 'string' }, key: { type: 'string' }, metrics: { type: 'string' } },
});
if (flags.help) { console.log(USAGE); process.exit(0); }
// --metrics on|off saves the choice about anonymous numbers. Off is the default.
if (flags.metrics !== undefined) {
  if (!['on', 'off'].includes(flags.metrics)) usageFail(NAME, '--metrics takes on or off', USAGE);
  const on = flags.metrics === 'on';
  if (!setMetrics(on)) usageFail(NAME, 'no home folder: set SPILLPROOF_HOME or HOME', USAGE);
  if (on) sendLater('installed'); // sent once ever: a second yes sends nothing
  console.log(`${NAME}: anonymous numbers are ${flags.metrics}${on && blocked() ? ', but nothing is sent while DO_NOT_TRACK or CI is set' : ''}. Every field: ${GUIDE_URL}`);
  process.exit(0);
}
// --engine: one answer of the contract as JSON on standard output, read from the local activity record. A failure prints the error shape.
if (flags.engine !== undefined) {
  const r = runEngine({ part: flags.engine, from: flags.from, to: flags.to, 'page-size': flags['page-size'], cursor: flags.cursor, action: flags.action, key: flags.key });
  console.log(r.out); if (r.err) process.stderr.write(r.err);
  process.exit(r.code);
}
if (flags.packs) { console.log(packsMarkdown()); process.exit(0); }
if (flags.json && flags.report) usageFail(NAME, 'use --json or --report, not both', USAGE);
// --ci screens the commits a pull request or a push adds (head, not base) by the general rules only. It takes no private list,
// no hashes and no settings file, and refuses to start when it is given one, by flag or by environment.
// --setup: one command installs the pre-commit, commit-msg and pre-push hooks for every repository of this machine.
if (flags.setup) {
  const home = process.env.SPILLPROOF_HOME || (process.env.HOME ? path.join(process.env.HOME, '.spillproof') : '');
  const sources = [];
  for (const spec of flags['private-source'] || []) { const p = parseSourceSpec(spec); if (p.fault) usageFail(NAME, p.fault, USAGE); sources.push(p.source); }
  const r = setup({ home, privateListCommand: flags['private-list-command'], privateSources: sources });
  if (!r.ok) usageFail(NAME, r.message, USAGE);
  console.log(`${NAME}: ${r.message}`);
  // The prompts go to the person's own terminal (standard error); a value shows there and nowhere else.
  const tty = process.stdin.isTTY;
  const askSync = (q) => { const a = spawnSync('/bin/sh', ['-c', 'printf "%s [y/N] " "$1" >&2; IFS= read -r a < /dev/tty; printf "%s" "$a"', 'sh', q], { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] }); return /^y/i.test(a.stdout || ''); };
  // Asked once, on a terminal only: without one there is no answer, and no answer is off.
  if (tty) askAtSetup({ ask: askSync, say: (l) => console.error(l) });
  // Without a command of its own, setup also makes the owner's private config repository, which the default list command reads.
  if (flags['private-list-command'] || sources.length) process.exit(0);
  const gh = ghRunner();
  let owner = positionals[0];
  if (!owner) { const u = gh(['api', 'user', '--jq', '.login']); owner = u.status === 0 ? u.stdout.trim() : ''; }
  if (!owner) usageFail(NAME, 'no owner: give a user or organization name, or sign in with gh', USAGE);
  const made = setupConfigRepo({
    owner, gh, tailnet: tailnetName(), log: (l) => console.log(`${NAME}: ${l}`),
    confirm: (p) => (tty ? askSync(`make the private repository ${p.repo}?`) : false),
    ask: (c) => (tty ? askSync(`add this ${c.kind} to your list: ${c.value}?`) : false),
  });
  process.exit(made.ok ? 0 : 1);
}
// --config-list prints the private list of an owner's config repository, one entry on each line: it is the default private list command.
if (flags['config-list'] !== undefined) {
  const r = readConfigRepo({ gh: ghRunner(), owner: flags['config-list'] });
  if (r.rule) { console.error(`${NAME}: ${r.rule}`); process.exit(1); }
  process.stdout.write(`${r.lines.join('\n')}\n`);
  process.exit(0);
}
// --pre-commit and --commit-msg warn and let the commit through when they cannot do their work: the pre-push check still stops it.
if (flags['pre-commit'] || flags['commit-msg'] !== undefined) {
  const cfg = loadPushConfig(flags.config);
  let opts = cfg.fault ? {} : cfg.opts;
  const dir = path.resolve(flags.repo || positionals[0] || '.');
  const t0 = Date.now();
  // The private list is read in one call to GitHub, started now and running while the staged changes are read; a fault only warns.
  const g = spawnSync('git', ['-C', dir, 'remote', 'get-url', 'origin'], { encoding: 'utf8' });
  const remoteUrl = g.status === 0 ? g.stdout.trim() : '';
  const reading = startConfigRead({ remoteUrl });
  const staged = flags['pre-commit'] ? stagedTexts(dir) : null;
  const first = await reading;
  // A read that failed is not tried again by the slower separate reads: the commit goes on and the push check reads the list.
  const dl = first && first.status === 0 ? withDefaultList({ opts, remoteUrl, cli: CLI, first }) : { opts };
  if (dl.opts) opts = dl.opts;
  const res = flags['pre-commit'] ? runPreCommit({ dir, opts, staged }) : runCommitMsg({ dir, file: flags['commit-msg'], opts, env: process.env, read: (f) => fs.readFileSync(f, 'utf8') });
  if (res.places?.length) recordActivity({ dir, step: 'commit', result: res.code ? 'refused' : res.lines.some((l) => l.startsWith('warning')) ? 'failed' : 'passed', ms: Date.now() - t0, finds: (res.findings || []).map((f) => ({ rule: f.rule, place: f.file })), places: res.places });
  for (const l of res.lines) console.error(`${NAME} ${flags['pre-commit'] ? 'pre-commit' : 'commit-msg'}: ${l}`);
  process.exit(res.code);
}
// --on-public runs right after a repository goes public: a whole audit by the general rules. SPILLPROOF_ADMIN_TOKEN (an admin
// token for that one repository) lets a sure find make the repository private at once; without it the run only reports.
// Exit 0 clean, 1 finds (the run fails), 2 a part could not be read.
if (flags['on-public']) {
  const given = ['config', 'wordlist', 'hashes'].filter((o) => flags[o] !== undefined).map((o) => `--${o}`);
  const envGiven = ['SPILLPROOF_WORDLIST', 'SPILLPROOF_HOME', 'SPILLPROOF_PRIVATE_LIST', 'SPILLPROOF_PRIVATE_LIST_COMMAND', 'SPILLPROOF_CONFIG'].filter((v) => process.env[v]);
  if (given.length || envGiven.length) usageFail(NAME, '--on-public uses the general rules only and takes no private list, hashes or settings file', USAGE);
  const t = parseTarget(positionals[0] || '');
  if (t.kind !== 'github') usageFail(NAME, t.fault || '--on-public takes a GitHub repository (owner/name)', USAGE);
  const adminToken = process.env.SPILLPROOF_ADMIN_TOKEN || '';
  delete process.env.SPILLPROOF_ADMIN_TOKEN;
  // By hand there is no event time: read the repository's own update time (the one the workflow event carries) so the run output states how long it was public.
  let publicAt = process.env.SPILLPROOF_PUBLIC_AT || '';
  if (!publicAt) { const u = defaultGh()(['api', `repos/${t.full}`, '--jq', '.updated_at']); if (u.status === 0) publicAt = u.stdout.trim(); }
  const r = onPublic({
    target: t.full, hasToken: Boolean(adminToken), publicAt,
    audit: (full) => runAudit({ target: full, opts: {}, gh: defaultGh(), clone: defaultClone(), fetchBytes: defaultFetchBytes(), log: (l) => console.error(`${NAME} audit: ${l}`) }),
    setPrivate: () => makePrivate(adminGh(adminToken), t.full),
  });
  for (const l of r.lines) console.log(l);
  process.exit(r.code);
}
if (flags.ci) {
  const given = ['config', 'wordlist', 'hashes'].filter((o) => flags[o] !== undefined).map((o) => `--${o}`);
  const envGiven = ['SPILLPROOF_WORDLIST', 'SPILLPROOF_HOME', 'SPILLPROOF_PRIVATE_LIST', 'SPILLPROOF_CONFIG'].filter((v) => process.env[v]);
  if (given.length || envGiven.length) usageFail(NAME, '--ci uses the general rules only and takes no private list, hashes or settings file', USAGE);
  const sha = OID; const zero = /^0+$/;
  const base = flags.base && !zero.test(flags.base) ? flags.base : '';
  if (base && !sha.test(base)) usageFail(NAME, '--base must be a full commit id', USAGE);
  const repo = path.resolve(positionals[0] || '.');
  const say = (l) => console.error(`${NAME} ci: ${l}`);
  const headRef = flags.head || 'HEAD';
  const res = runPush({ dir: repo, lines: `${headRef} ${headRef} refs/heads/ci ${base || '0'.repeat(40)}\n`, opts: { ci: { base, rules: flags.rules ? path.resolve(flags.rules) : '' }, findingsDir: fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-ci-')) } });
  delete res.record;
  for (const l of pushReport(res)) say(l);
  process.exit(res.pass ? 0 : 1);
}
// --push reads the lines git gives a pre-push hook on standard input and screens only the commits the remote lacks.
if (flags.push) {
  setDeadline(DEADLINE_MS);
  const repo = path.resolve(positionals[0] || '.');
  const say = (l) => console.error(`${NAME} pre-push: ${l}`);
  const cfg = loadPushConfig(flags.config);
  if (cfg.fault) { say(`refused: ${cfg.fault}`); reportFault('settings', 'push:settings'); process.exit(1); }
  if (cfg.note) say(cfg.note);
  const urlOf = flags.url || (() => { const g = spawnSync('git', ['-C', repo, 'remote', 'get-url', flags.remote || 'origin'], { encoding: 'utf8' }); return g.status === 0 ? g.stdout.trim() : ''; })();
  // The read of the private list and the question to the remote start together, so the two waits on the network run side by side.
  const tStart = Date.now();
  const askTarget = flags.url || flags.remote || '';
  const [first, remoteAnswer] = await Promise.all([startConfigRead({ remoteUrl: urlOf }), askTarget ? startAskRemote(repo, askTarget) : Promise.resolve(null)]);
  const dl = withDefaultList({ opts: cfg.opts, dir: repo, remoteUrl: urlOf, cli: CLI, first });
  if (dl.fault) { say(`refused: ${dl.fault}`); recordActivity({ dir: repo, url: urlOf, step: 'push', result: 'failed', ms: Date.now() - tStart, finds: [], places: [], parts: dl.stats }); reportFault('private-list', 'push:list'); process.exit(1); }
  cfg.opts = { ...(remoteAnswer ? { ...dl.opts, remoteAnswer } : dl.opts), ...(dl.stats ? { listStats: dl.stats } : {}) };
  let lines = '';
  try { lines = fs.readFileSync(0, 'utf8'); } catch { /* nothing to push */ }
  const t0 = Date.now();
  let res;
  // A fault the check did not plan for (a full disk, a folder it cannot write) stops the push with one line, never a stack trace.
  try { res = runPush({ dir: repo, lines, remote: flags.remote || '', url: flags.url || '', opts: cfg.opts }); } catch (e) {
    say(`refused: the check could not finish (${e && e.code ? e.code : 'internal error'}): free some disk space or fix the folder it writes to, then push again`); reportFault('internal', 'push:check'); process.exit(1);
  }
  if (res.faultClass) reportFault(res.faultClass, `push:${res.faultClass === 'private-list' ? 'list' : res.faultClass}`);
  const pass = res.pass;
  if (res.scanned || res.findings.length || res.faults.length) recordActivity({ dir: repo, url: urlOf, step: 'push', result: pass ? 'passed' : res.findings.length ? 'refused' : 'failed', ms: Date.now() - t0, finds: res.findings.map((f) => ({ rule: f.rule, place: f.file })), places: res.places, parts: res.parts });
  for (const l of pushReport(res)) say(l);
  process.exit(res.pass ? 0 : 1);
}
if (flags['install-hook']) {
  const r = installHook(positionals[0] || '.');
  if (!r.ok) usageFail(NAME, r.message, USAGE);
  console.log(`${NAME}: ${r.message}`);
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
  for (const k of ['patternFile']) if (typeof opts[k] === 'string') opts[k] = path.resolve(path.dirname(flags.config), opts[k]);
}
if (flags['allow-no-wordlist']) opts.allowNoWordlist = true;
if (flags.package) opts.packageMode = true;
// --audit-all runs the audit above on every public repository of an owner (the signed-in user with none), a few at a time, and writes
// ~/.spillproof/report.json after each one. A list of names or folders works too. Exit 0 when every repository was read, 1 when any was not, 2 for a wrong option.
if (flags['audit-all']) {
  const n = flags['at-once'] === undefined ? DEFAULT_AT_ONCE : Number(flags['at-once']);
  if (!Number.isInteger(n) || n < 1 || n > 32) usageFail(NAME, '--at-once takes a number from 1 to 32', USAGE);
  const file = reportPath(); if (!file) usageFail(NAME, 'no home folder: set SPILLPROOF_HOME or HOME', USAGE);
  const one = positionals.length === 1 && /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(positionals[0]) && !fs.existsSync(positionals[0]);
  let names = positionals;
  if (!positionals.length || one) {
    const l = listRepositories({ owner: positionals[0], forks: Boolean(flags.forks), archived: Boolean(flags.archived), gh: (a) => spawnSync('gh', a, { encoding: 'utf8' }) });
    if (l.fault) { console.error(`${NAME}: ${l.fault}`); process.exit(1); }
    names = l.names;
  }
  if (!names.length) { console.log('no repositories to check'); process.exit(0); }
  const cfg = flags.config ? ['--config', flags.config] : [];
  const out = await runAll({ names, atOnce: n, file, say: (l) => console.log(l), run: childRunner({ cli: CLI, args: cfg, log: (l) => console.log(l) }) });
  const rep = out.report || { repositories: [] };
  const c = (s) => rep.repositories.filter((r) => r.state === s).length;
  console.log(`${rep.repositories.length} repositories: ${c('clean')} clean, ${c('leaking')} leaking, ${c('not-read')} not read. Report: ${file}`);
  process.exit(exitOf(rep));
}
// --audit reads a whole repository at any time: a folder, or a GitHub repository (owner/name or its address), with all its history and its text on GitHub.
// --before-public is the same audit and refuses to run without a private list. Run it before a repository goes public (GitHub has no hook for that switch).
// Exit 0 clean, 1 finds, 2 a part could not be read (or a usage fault). --resume goes on from the parts an earlier stopped run finished.
if (flags.audit || flags['before-public']) {
  opts.requirePrivateList = Boolean(flags['before-public']);
  const t = parseTarget(positionals[0] || '.');
  if (t.fault) usageFail(NAME, t.fault, USAGE);
  const g = t.kind === 'folder' ? spawnSync('git', ['-C', t.dir, 'remote', 'get-url', 'origin'], { encoding: 'utf8' }) : null;
  const dl = withDefaultList({ opts, dir: t.dir, remoteUrl: t.kind === 'github' ? `https://github.com/${t.full}` : g && g.status === 0 ? g.stdout.trim() : '', cli: CLI });
  if (dl.fault) { console.error(`${NAME}: refused: ${dl.fault}`); process.exit(2); }
  let res;
  try { res = runAudit({ target: positionals[0] || '.', opts: dl.opts, gh: defaultGh(), clone: defaultClone(), fetchBytes: defaultFetchBytes(), log: (l) => console.error(`${NAME} audit: ${l}`), resume: Boolean(flags.resume) }); } catch (e) { usageFail(NAME, e.message, USAGE); }
  if (flags.json) console.log(JSON.stringify({ pass: res.pass, finds: res.findings.reduce((s, f) => s + f.count, 0), findings: res.findings, unreadable: res.unreadable, notes: res.notes, parts: res.parts, target: res.target }));
  else { for (const l of auditLines(res)) console.log(l); for (const n of res.notes) console.log(`note: ${n}`); }
  process.exit(res.pass ? 0 : res.findings.length ? 1 : 2);
}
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
// With nothing set, a scan of a repository reads the private list from its owner's config repository; a public one stops it.
if (flags.diff === undefined) {
  const g = spawnSync('git', ['-C', target, 'remote', 'get-url', 'origin'], { encoding: 'utf8' });
  const dl = withDefaultList({ opts, dir: target, remoteUrl: g.status === 0 ? g.stdout.trim() : '', cli: CLI });
  if (dl.fault) { console.error(`${NAME}: refused: ${dl.fault}`); process.exit(2); }
  opts = dl.opts;
}
const t0 = Date.now();
const res = flags.diff !== undefined ? runDiff(diffText, { patternFile: opts.patternFile, privateListCommand: opts.privateListCommand, privateSources: opts.privateSources, privateLines: opts.privateLines, classes: { ticketTeams: opts.ticketTeams, privateRepoNames: opts.privateRepoNames } }) : (() => { try { return runGate(target, opts); } catch (e) { if (e.configFault) { console.error(`${NAME}: refused: ${e.message}`); process.exit(2); } throw e; } })();
if (flags.audit || flags['before-public']) recordActivity({ dir: target, step: 'audit', result: res.pass ? 'passed' : res.findings.length ? 'refused' : 'failed', ms: Date.now() - t0, finds: res.findings.map((f) => ({ rule: f.rule, place: f.file })), readAll: true });
// A tool fault (gitleaks missing) is not a finding: its line goes to standard error, and the findings found anyway are still
// reported. Exit 1 when there are findings, 2 when the fault is the only problem.
if (res.fault) console.error(`${NAME}: tool fault: ${res.fault}`);
// Notes say which checks were skipped or limited. A release workflow and the pre-push hook read --report's
// standard output as one JSON object, so there the notes go to standard error.
const notes = res.notes.map((n) => `note: ${n}`);
if (report) { for (const n of notes) console.error(n); console.log(JSON.stringify({ result: res.pass ? 'pass' : 'fail', commit: res.commit || null, findings: res.findings.length, ...(res.fault ? { fault: res.fault } : {}) })); }
else if (json) console.log(JSON.stringify({ pass: res.pass, findings: res.findings, warnings: res.warnings || [], notes: res.notes, commit: res.commit || null, ...(res.fault ? { fault: res.fault } : {}) }));
else { for (const f of res.findings) console.log(`${f.rule} ${f.file}:${f.line}${messageOf(f.rule) ? `  ${messageOf(f.rule)}` : ''}`); for (const f of res.warnings || []) console.log(`warning: ${f.rule} ${f.file}:${f.line}  ${messageOf(f.rule)}`); for (const n of notes) console.log(n); if (res.pass) console.log('PASS'); else if (res.findings.length > 0) console.log(`FAIL (${res.findings.length} finding${res.findings.length === 1 ? '' : 's'})`); }
process.exit(res.pass ? 0 : res.findings.length > 0 ? 1 : 2);
