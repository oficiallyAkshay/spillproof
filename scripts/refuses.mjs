// One CI step for each kind of leak Spillproof must refuse. A step builds a made-up leak while it runs, in a temporary
// repository, pushes it through the scanner's push mode and passes only when the scanner refuses it with the rule for that kind.
// Each step first runs the same repository without the leak: the scanner must let that one pass, so a refusal is the leak's and
// no other fault's. Nothing prints a matched value, and no list is written to disk: the private list and the settings are
// handed to the scanner in one environment variable, in memory, with --config env:NAME.
//   node scripts/refuses.mjs <step> [--cli <path to the scanner>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_CLI = path.join(ROOT, 'bin', 'spillproof.mjs');
const ID = { name: 'ci-bot', email: 'ci-bot@users.noreply.github.com' };
const ZERO = '0'.repeat(40);
const VAR = 'SPILLPROOF_STEP_LISTS';

// Values put together while the step runs, from parts that no rule matches.
const WORD = ['zqxstep', 'privateword'].join('');
const REPO = ['hollow', 'orchard', 'ledger'].join('-');
const TOKEN = ['ghp', '_', 'Zq8Lm2Xv5Rt9Kb3Nw7Yc1Hd4Fs6Gj0PaE2Uo'].join('');
const ADDRESS = [10, 42, 7, 19].join('.');
const MAIL = ['jane.doe', ['orchard-mail', 'net'].join('.')].join('@');

const git = (cwd, args) => {
  const env = { PATH: process.env.PATH, HOME: os.tmpdir(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: ID.name, GIT_AUTHOR_EMAIL: ID.email, GIT_COMMITTER_NAME: ID.name, GIT_COMMITTER_EMAIL: ID.email };
  const r = spawnSync('git', ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd, env, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed`);
  return r.stdout.trim();
};
const put = (dir, rel, text) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const commitAll = (dir, msg) => { git(dir, ['add', '-A', '-f']); git(dir, ['commit', '-q', '-m', msg]); };
const newRepo = (tmp, name) => { const d = path.join(tmp, name); fs.mkdirSync(d); git(d, ['init', '-q', '-b', 'main']); put(d, 'README.md', '# project\n'); commitAll(d, 'first'); return d; };

// A scenario: { dir, args, lines, settings?, list?, env? }. `leak` false builds the clean twin.
const content = (rel, leakText) => (tmp, leak) => {
  const dir = newRepo(tmp, 'work');
  put(dir, rel, leak ? leakText : 'export const value = 1;\n');
  commitAll(dir, 'add file');
  return { dir, lines: line(git(dir, ['rev-parse', 'HEAD']), ZERO), settings: {}, list: [] };
};
const line = (sha, rsha) => `refs/heads/main ${sha} refs/heads/main ${rsha}\n`;

// The pushed history shares the remote's first commit, or (leak) starts from a first commit of its own.
function oldHistory(tmp, leak) {
  const remote = path.join(tmp, 'remote.git');
  git(tmp, ['init', '-q', '--bare', '-b', 'main', remote]);
  const seed = newRepo(tmp, 'seed');
  git(seed, ['push', '-q', remote, 'main']);
  const base = git(seed, ['rev-parse', 'HEAD']);
  let dir = seed;
  if (leak) {
    dir = path.join(tmp, 'work'); fs.mkdirSync(dir); git(dir, ['init', '-q', '-b', 'main']);
    put(dir, 'README.md', '# another project\n'); commitAll(dir, 'unrelated first');
  }
  put(dir, 'src/a.mjs', 'export const a = 1;\n'); commitAll(dir, 'next');
  return { dir, args: ['--url', remote], lines: line(git(dir, ['rev-parse', 'HEAD']), base), settings: {}, list: [] };
}

// A public GitHub address, no list anywhere, and a `gh` that finds no config repository: the push must stop. The clean twin has the list and no remote.
function missingList(tmp, leak) {
  const dir = newRepo(tmp, 'work');
  const url = `https://github.com/${['made-up', 'owner'].join('-')}/demo.git`;
  const bin = path.join(tmp, 'bin'); fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'gh'), '#!/bin/sh\necho "Not Found (HTTP 404)" >&2\nexit 1\n', { mode: 0o755 });
  const lines = line(git(dir, ['rev-parse', 'HEAD']), ZERO);
  return { dir, args: leak ? ['--url', url] : [], lines, settings: {}, list: [], noConfig: leak, env: { PATH: `${bin}${path.delimiter}${process.env.PATH}` } };
}

export const STEPS = {
  'refuses-old-history': { rule: 'old-history', make: oldHistory },
  'refuses-private-words': { rule: 'private-word', make: (tmp, leak) => ({ ...content('docs/notes.md', `The codename ${WORD} is here.\n`)(tmp, leak), list: [WORD] }) },
  'refuses-repo-names': { rule: 'private-repo-name', make: (tmp, leak) => ({ ...content('docs/notes.md', `Moved out of ${REPO} last week.\n`)(tmp, leak), settings: { privateRepoNames: [REPO] } }) },
  'refuses-keys': { rule: 'github-pat', make: content('src/cloud.mjs', `export const token = '${TOKEN}';\n`) },
  'refuses-addresses': { rule: 'private-ip', make: content('src/net.mjs', `export const HOST = 'http://${ADDRESS}:8080/tables';\n`) },
  'refuses-contacts': { rule: 'unknown-email', make: content('docs/contact.md', `Write to ${MAIL} for help.\n`) },
  'refuses-files': { rule: 'database-file', make: (tmp, leak) => { const dir = newRepo(tmp, 'work'); put(dir, leak ? ['people', 'sqlite'].join('.') : 'people.txt', 'rows\n'); commitAll(dir, 'add file'); return { dir, lines: line(git(dir, ['rev-parse', 'HEAD']), ZERO), settings: {}, list: [] }; } },
  'refuses-missing-list': { rule: 'config-repo-missing', make: missingList, noListRun: true },
};

// Runs the scanner once on a scenario. -> { status, text } with the scanner's own lines.
function runScanner(cli, sc, tmp, withList) {
  const home = fs.mkdtempSync(path.join(tmp, 'home-'));
  const env = { PATH: process.env.PATH, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', SPILLPROOF_FINDINGS_DIR: fs.mkdtempSync(path.join(tmp, 'find-')), ...(sc.env || {}) };
  const args = [cli, '--push', sc.dir, ...(sc.args || [])];
  if (withList) {
    // The settings are in one variable and the list in another, both in memory: the list command prints the second.
    env.SP_STEP_LIST = (sc.list.length ? sc.list : ['zqxunused']).join('\n');
    env[VAR] = JSON.stringify({ 'push.json': JSON.stringify({ allowedNames: [ID.name], allowedEmails: [ID.email], privateListCommand: 'printf "%s\\n" "$SP_STEP_LIST"', ...sc.settings }) });
    args.push('--config', `env:${VAR}`);
  }
  const r = spawnSync(process.execPath, args, { cwd: tmp, env, input: sc.lines, encoding: 'utf8', timeout: 120000 });
  return { status: r.error ? 127 : r.status, text: `${r.stdout || ''}${r.stderr || ''}` };
}

// -> { ok, why }: `why` is one plain line and holds no matched text.
export function runStep(name, { cli = DEFAULT_CLI } = {}) {
  const step = STEPS[name];
  if (!step) return { ok: false, why: `no step named ${name}` };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-step-'));
  try {
    const clean = step.make(path.join(fs.mkdtempSync(path.join(tmp, 'c-'))), false);
    const c = runScanner(cli, clean, tmp, true);
    if (c.status !== 0) return { ok: false, why: `the scanner did not pass the repository without the leak (exit ${c.status}), so a refusal would prove nothing` };
    const leaked = step.make(fs.mkdtempSync(path.join(tmp, 'l-')), true);
    const r = runScanner(cli, leaked, tmp, !leaked.noConfig);
    if (r.status === 0) return { ok: false, why: 'the scanner let the leak pass' };
    if (r.status !== 1) return { ok: false, why: `the scanner stopped with exit ${r.status}, not a refusal` };
    if (!new RegExp(`refused: ${step.rule}\\b`).test(r.text)) return { ok: false, why: `the scanner refused, but not with the rule ${step.rule}` };
    return { ok: true, why: `the scanner refused the made-up leak with ${step.rule}` };
  } finally {
    // A folder the scanner still writes into can resist one removal; the verdict is already known, so a leftover temp folder never fails the step.
    try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* best effort */ }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [name, flag, cli] = process.argv.slice(2);
  const res = runStep(name, flag === '--cli' ? { cli: path.resolve(cli) } : {});
  console.log(`${name}: ${res.ok ? 'ok' : 'FAIL'}: ${res.why}`);
  process.exit(res.ok ? 0 : 1);
}
