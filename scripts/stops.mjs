// One CI step for each way a part of a push can fail or be slow. A step builds the failure while it runs, in a temporary repository
// with the pre-push hook installed, and passes only when the push is stopped (exit 1), in under 60 seconds, with one plain line
// that says what failed, and no stack trace. Each step first runs the same push without the failure: it must pass, so the stop is
// the failure's and no other fault's. The private list is one made-up entry in an environment variable, never a file.
//   node scripts/stops.mjs <step> [--cli <path to the scanner>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { installHook } from '../src/hookinstall.mjs';

// No git setting of the machine (a shared hooks folder, a template) reaches the repositories built here.
process.env.GIT_CONFIG_GLOBAL = '/dev/null'; process.env.GIT_CONFIG_NOSYSTEM = '1';
for (const k of Object.keys(process.env)) if (/^GIT_CONFIG_(COUNT|KEY_|VALUE_)/.test(k)) delete process.env[k];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_CLI = path.join(ROOT, 'bin', 'spillproof.mjs');
const ID = { name: 'ci-bot', email: 'ci-bot@users.noreply.github.com' };
const ZERO = '0'.repeat(40);
const MINUTE = 60000;
const WORD = ['zqxstop', 'privateword'].join('');
const LIST_CMD = 'printf "%s\\n" "$SP_STEP_LIST"';

const GIT_ENV = { PATH: process.env.PATH, HOME: os.tmpdir(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: ID.name, GIT_AUTHOR_EMAIL: ID.email, GIT_COMMITTER_NAME: ID.name, GIT_COMMITTER_EMAIL: ID.email };
const git = (cwd, args, input) => {
  const r = spawnSync('git', ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=', ...args], { cwd, env: GIT_ENV, encoding: 'utf8', input, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed`);
  return r.stdout.trim();
};
const put = (dir, rel, text) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const commitAll = (dir, msg) => { git(dir, ['add', '-A', '-f']); git(dir, ['commit', '-q', '-m', msg]); };
const line = (ref, sha, rsha = ZERO) => `${ref} ${sha} ${ref} ${rsha}\n`;
const stub = (tmp, body) => { const d = fs.mkdtempSync(path.join(tmp, 'stub-')); const f = path.join(d, 'tool'); fs.writeFileSync(f, `#!/bin/sh\n${body}\n`, { mode: 0o755 }); return f; };

// The machine's own template hooks are cleared first: the hook under test is spillproof's alone.
const hookIn = (dir, cli) => { fs.rmSync(path.join(dir, '.git', 'hooks'), { recursive: true, force: true }); return installHook(dir, { cli }); };

// A bare remote, a clone with the hook and one new commit. `cli` is the scanner the hook calls.
function world(tmp, cli) {
  const remote = path.join(tmp, 'remote.git');
  git(tmp, ['init', '-q', '--bare', '-b', 'main', remote]);
  const seed = path.join(tmp, 'seed'); fs.mkdirSync(seed); git(seed, ['init', '-q', '-b', 'main']);
  put(seed, 'README.md', '# project\n'); commitAll(seed, 'first'); git(seed, ['push', '-q', remote, 'main']);
  const work = path.join(tmp, 'work'); git(tmp, ['clone', '-q', remote, work]);
  const i = hookIn(work, cli); if (!i.ok) throw new Error(i.message);
  put(work, 'src/b.mjs', 'export const b = 2;\n'); commitAll(work, 'work');
  const home = fs.mkdtempSync(path.join(tmp, 'home-'));
  const env = { PATH: process.env.PATH, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', SPILLPROOF_NO_ACTIVITY: '1', SPILLPROOF_CLI: cli, SP_STEP_LIST: WORD, SPILLPROOF_PRIVATE_LIST_COMMAND: LIST_CMD, SPILLPROOF_FINDINGS_DIR: fs.mkdtempSync(path.join(tmp, 'find-')) };
  const lines = line('refs/heads/main', git(work, ['rev-parse', 'HEAD']), git(work, ['rev-parse', 'origin/main']));
  return { remote, work, env, lines, hook: path.join(work, '.git', 'hooks', 'pre-push') };
}
// Runs the hook of a world once: -> { status, text, ms }.
export const push = (w, { env = {}, url = w.remote, lines = w.lines, cwd = w.work, hook = w.hook } = {}) => new Promise((resolve) => {
  const t = Date.now(); let text = '';
  const c = spawn('sh', [hook, 'origin', url], { cwd, env: { ...w.env, ...env } });
  c.stderr.on('data', (d) => { text += d; }); c.stdout.on('data', (d) => { text += d; });
  // A hook that stops at once may end before it reads its input. The exit code still decides the step.
  c.stdin.on('error', (e) => { if (e.code !== 'EPIPE') throw e; });
  c.stdin.end(lines);
  c.on('close', (status) => resolve({ status, text, ms: Date.now() - t }));
});

// A scenario: make(tmp, cli) -> { clean(), broken(), cleanOk? }, each -> a result of push().
const list = (cmdOrEnv, extra = {}) => (tmp, cli) => { const w = world(tmp, cli); return { clean: () => push(w), broken: () => push(w, { env: cmdOrEnv(tmp, w), ...extra }) }; };
const gitleaks = (body, extra = {}) => list((tmp) => ({ SPILLPROOF_GITLEAKS: stub(tmp, body), ...extra }));

// A copy of the scanner folder, for a missing or half copied install.
function copyOf(tmp) {
  const copy = path.join(tmp, 'sp'); fs.mkdirSync(copy);
  for (const d of ['bin', 'src', 'rules']) fs.cpSync(path.join(ROOT, d), path.join(copy, d), { recursive: true });
  for (const f of ['policy.json', 'package.json']) fs.copyFileSync(path.join(ROOT, f), path.join(copy, f));
  return copy;
}

export const STEPS = {
  'stops-list-missing': { re: /no private list is set/, make: list(() => ({ SPILLPROOF_PRIVATE_LIST_COMMAND: '' })) },
  'stops-list-empty': { re: /no entry/, make: list(() => ({ SPILLPROOF_PRIVATE_LIST_COMMAND: 'true' })) },
  'stops-list-slow': { re: /did not answer/, make: list(() => ({ SPILLPROOF_PRIVATE_LIST_COMMAND: 'sleep 30', SPILLPROOF_LIST_TIMEOUT_MS: '700' })) },
  'stops-list-half-read': { re: /not a valid pattern/, make: list((tmp) => ({ SPILLPROOF_PRIVATE_LIST_COMMAND: stub(tmp, 'echo "fine-entry"\necho "(unclosed"') })) },
  'stops-list-refused': {
    re: /private list source .* cannot be read/,
    make: (tmp, cli) => {
      const w = world(tmp, cli);
      // A GitHub that refuses the read: a `gh` that answers 403.
      const bin = path.join(tmp, 'bin'); fs.mkdirSync(bin);
      fs.writeFileSync(path.join(bin, 'gh'), '#!/bin/sh\necho "HTTP 403" >&2\nexit 1\n', { mode: 0o755 });
      const cfg = path.join(tmp, 'sources.json'); fs.writeFileSync(cfg, JSON.stringify({ privateSources: [{ type: 'repo', repo: 'made-up-owner/lists', path: 'words.txt' }] }));
      return { clean: () => push(w), broken: () => push(w, { env: { SPILLPROOF_PRIVATE_LIST_COMMAND: '', SPILLPROOF_CONFIG: cfg, PATH: `${bin}${path.delimiter}${process.env.PATH}` } }) };
    },
  },
  'stops-no-network': { re: /the remote did not answer/, make: list(() => ({}), { url: 'http://127.0.0.1:9/none.git' }) },
  'stops-gitleaks-missing': { re: /gitleaks not found/, make: list(() => ({ SPILLPROOF_GITLEAKS: '/nonexistent/gitleaks' })) },
  'stops-gitleaks-old': { re: /failed to run \(exit status 1\); install a current gitleaks/, make: gitleaks('echo "Error: unknown flag: --ignore-gitleaks-allow" >&2; exit 1') },
  'stops-gitleaks-crash': { re: /failed to run \(killed by SIG/, make: gitleaks('kill -SEGV $$') },
  'stops-gitleaks-hang': { re: /failed to run \(it did not finish in time\)/, make: gitleaks('sleep 60', { SPILLPROOF_GITLEAKS_TIMEOUT_MS: '1200' }) },
  'stops-scanner-missing': {
    re: /SPILLPROOF_CLI must point/,
    make: (tmp) => { const copy = copyOf(tmp); const cli = path.join(copy, 'bin', 'spillproof.mjs'); const w = world(tmp, cli); return { clean: () => push(w), broken: () => push(w, { env: { SPILLPROOF_CLI: path.join(copy, 'bin', 'gone.mjs') } }) }; },
  },
  'stops-scanner-half-copied': {
    re: /the spillproof folder is not whole \(src\/push\.mjs/,
    make: (tmp) => { const copy = copyOf(tmp); const cli = path.join(copy, 'bin', 'spillproof.mjs'); const w = world(tmp, cli); return { clean: () => push(w), broken: async () => { fs.rmSync(path.join(copy, 'src', 'push.mjs')); return push(w); } }; },
  },
  // The push holds 10,000 files, the last of them with a private word: it is refused, in time, and the one line names the rule.
  'stops-many-files': { re: /refused: private-word/, multi: true, make: (tmp, cli) => manyFiles(tmp, cli) },
  // Two pushes of the same refused change at once: both end, both refused.
  'stops-two-pushes': { re: /refused: private-word/, multi: true, make: (tmp, cli) => twoPushes(tmp, cli) },
  'stops-full-disk': { re: /the check could not finish \(ENOENT\)/, make: list((tmp) => ({ TMPDIR: path.join(tmp, 'no-such-tmp') })) },
  'stops-shallow-clone': {
    re: /this clone is shallow.*git fetch --unshallow/,
    make: (tmp, cli) => {
      const w = world(tmp, cli);
      const deep = path.join(tmp, 'deep'); git(tmp, ['clone', '-q', `file://${w.remote}`, deep]); hookIn(deep, cli);
      put(deep, 'src/c.mjs', 'export const c = 3;\n'); commitAll(deep, 'deep work');
      const shallow = path.join(tmp, 'shallow'); git(tmp, ['clone', '-q', '--depth', '1', `file://${w.remote}`, shallow]); hookIn(shallow, cli);
      put(shallow, 'src/c.mjs', 'export const c = 3;\n'); commitAll(shallow, 'shallow work');
      const mk = (d) => ({ cwd: d, hook: path.join(d, '.git', 'hooks', 'pre-push'), lines: line('refs/heads/main', git(d, ['rev-parse', 'HEAD']), git(d, ['rev-parse', 'origin/main'])) });
      return { clean: () => push(w, mk(deep)), broken: () => push(w, mk(shallow)) };
    },
  },
  'stops-no-base-commit': {
    re: /the base commit of this change is not in the clone: fetch the whole history/,
    make: (tmp, cli) => {
      const w = world(tmp, cli);
      const ci = (base) => new Promise((resolve) => {
        const t = Date.now(); let text = '';
        const c = spawn(process.execPath, [cli, '--ci', '--base', base, w.work], { cwd: w.work, env: w.env });
        c.stderr.on('data', (d) => { text += d; }); c.stdout.on('data', (d) => { text += d; });
        c.on('close', (status) => resolve({ status, text, ms: Date.now() - t }));
      });
      return { clean: () => ci(git(w.work, ['rev-parse', 'origin/main'])), broken: () => ci('a'.repeat(40)) };
    },
  },
};

function manyFiles(tmp, cli) {
  const w = world(tmp, cli);
  const body = 'export const v = 1;\n';
  const fast = (leak) => {
    const parts = ['commit refs/heads/big', `author ${ID.name} <${ID.email}> 1700000000 +0000`, `committer ${ID.name} <${ID.email}> 1700000000 +0000`, 'data 3', 'big', `from ${git(w.work, ['rev-parse', 'HEAD'])}`];
    for (let i = 0; i < 10000; i++) parts.push(`M 644 inline many/f${i}.mjs`, `data ${body.length}`, body);
    const last = leak ? `// ${WORD}\n` : body;
    parts.push('M 644 inline many/last.mjs', `data ${last.length}`, last);
    git(w.work, ['fast-import', '--quiet', '--force'], `${parts.join('\n')}\n`);
    return line('refs/heads/big', git(w.work, ['rev-parse', 'big']), git(w.work, ['rev-parse', 'origin/main']));
  };
  return { clean: () => push(w, { lines: fast(false) }), broken: () => push(w, { lines: fast(true) }) };
}

function twoPushes(tmp, cli) {
  const w = world(tmp, cli);
  put(w.work, 'docs/notes.md', `The codename ${WORD} is here.\n`); commitAll(w.work, 'leak');
  const lines = line('refs/heads/main', git(w.work, ['rev-parse', 'HEAD']), git(w.work, ['rev-parse', 'origin/main']));
  const clean = world(fs.mkdtempSync(path.join(tmp, 'c-')), cli);
  const both = (x, ar) => Promise.all([push(x, ar), push(x, ar)]);
  const merge = (rs) => ({ status: rs.every((r) => r.status === rs[0].status) ? rs[0].status : 99, text: rs[0].text, ms: Math.max(...rs.map((r) => r.ms)) });
  return { clean: async () => merge(await both(clean, {})), broken: async () => merge(await both(w, { lines })) };
}

// -> { ok, why }: `why` is one plain line and holds no matched text.
export async function runStep(name, { cli = DEFAULT_CLI } = {}) {
  const step = STEPS[name];
  if (!step) return { ok: false, why: `no step named ${name}` };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-stop-'));
  try {
    const sub = () => fs.mkdtempSync(path.join(tmp, 's-'));
    const c = await step.make(sub(), cli).clean();
    if (c.status !== 0) return { ok: false, why: `the push without the failure did not pass (exit ${c.status}), so a stop would prove nothing` };
    const r = await step.make(sub(), cli).broken();
    if (r.status === 0) return { ok: false, why: 'the push went through' };
    if (r.status !== 1) return { ok: false, why: `the push ended with exit ${r.status}, not a stop` };
    if (r.ms >= MINUTE) return { ok: false, why: `the push took ${r.ms} ms, not under a minute` };
    if (/\bat .*:\d+:\d+|node:internal/.test(r.text)) return { ok: false, why: 'the push printed a stack trace' };
    if (!step.re.test(r.text)) return { ok: false, why: 'the push stopped, but not with the reason of this failure' };
    if (!step.multi) {
      const lines = r.text.trim().split('\n').filter((l) => !/no settings file/.test(l));
      if (lines.length !== 1) return { ok: false, why: `the push printed ${lines.length} lines, not one` };
    }
    return { ok: true, why: `the push was stopped in ${r.ms} ms with its reason` };
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* best effort */ }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [name, flag, cli] = process.argv.slice(2);
  const res = await runStep(name, flag === '--cli' ? { cli: path.resolve(cli) } : {});
  console.log(`${name}: ${res.ok ? 'ok' : 'FAIL'}: ${res.why}`);
  process.exit(res.ok ? 0 : 1);
}
