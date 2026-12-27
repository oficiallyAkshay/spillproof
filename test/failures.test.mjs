// What a push does when a part of it fails or is slow. Each case: the push is stopped (exit 1), in under a minute, with one plain line
// that says what failed and what to do. Every word and leak here is synthetic.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { installHook } from '../src/hookinstall.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { pushReport, redactNames } from '../src/push.mjs';
import { mk, sh, GIT_ENV, TEST_CMD, OK_ID } from './helpers.mjs';
import { PRIVATE_WORD } from './plants.mjs';

process.env.GIT_CONFIG_GLOBAL = '/dev/null'; process.env.GIT_CONFIG_NOSYSTEM = '1';
for (const k of Object.keys(process.env)) if (/^GIT_CONFIG_(COUNT|KEY_|VALUE_)/.test(k)) delete process.env[k];
const BIN = path.join(ROOT, 'bin', 'spillproof.mjs');
const ZERO = '0'.repeat(40);
const write = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
const commit = (dir, msg) => { sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', '-m', msg]); };
const rev = (dir, r = 'HEAD') => sh(dir, ['rev-parse', r]).trim();
const line = (ref, sha, rsha = ZERO) => `${ref} ${sha} ${ref} ${rsha}\n`;
const MINUTE = 60000;

function world() {
  const base = mk('fail-');
  const remote = path.join(base, 'remote.git');
  sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const seed = path.join(base, 'seed'); fs.mkdirSync(seed); sh(seed, ['init', '-q', '-b', 'main']);
  write(seed, 'README.md', '# project\n'); commit(seed, 'first');
  sh(seed, ['push', '-q', remote, 'main']);
  const work = path.join(base, 'work'); sh(base, ['clone', '-q', remote, work]);
  { const i = installHook(work); assert.ok(i.ok, i.message); }
  write(work, 'src/b.mjs', 'export const b = 2;\n'); commit(work, 'work');
  const home = mk('home-');
  const env = { ...GIT_ENV, HOME: home, SPILLPROOF_CLI: BIN, SPILLPROOF_PRIVATE_LIST_COMMAND: TEST_CMD, SPILLPROOF_FINDINGS_DIR: mk('find-') };
  const hookFile = path.join(work, '.git', 'hooks', 'pre-push');
  const lines = line('refs/heads/main', rev(work), rev(work, 'origin/main'));
  return { base, remote, work, home, env, lines, hookFile, hook: (extra = {}, url = remote, input = line('refs/heads/main', rev(work), rev(work, 'origin/main'))) => timed(() => spawnSync('sh', [hookFile, 'origin', url], { cwd: work, env: { ...env, ...extra }, encoding: 'utf8', input })) };
}
const timed = (f) => { const t = Date.now(); const r = f(); r.ms = Date.now() - t; return r; };
// The push was stopped, in time, with one plain line that is no stack trace and holds no private word.
function stopped(r, re) {
  assert.equal(r.status, 1, r.stderr);
  assert.ok(r.ms < MINUTE, `took ${r.ms} ms`);
  const out = r.stderr.trim().split('\n').filter((l) => !/no settings file/.test(l));
  assert.equal(out.length, 1, r.stderr);
  assert.match(out[0], re);
  assert.ok(!/\bat .*:\d+:\d+|node:internal/.test(r.stderr), 'a stack trace');
  assert.ok(!r.stderr.includes(PRIVATE_WORD));
}
const stub = (body) => { const d = mk('stub-'); const f = path.join(d, 'tool'); fs.writeFileSync(f, `#!/bin/sh\n${body}\n`, { mode: 0o755 }); return { dir: d, file: f }; };

// ---- the private list
test('list command missing, empty, failing, half read or slow: the push stops with the list named', () => {
  const w = world();
  const half = stub(`echo "fine-entry"\necho "(unclosed"\nexit 0`);
  const cases = [
    ['', /no private list is set/],
    ['exit 3', /the command that gives the private list did not answer/],
    ['true', /no entry/],
    ['echo "# only a note"', /answered with no entry/],
    [`'${half.file}'`, /not a valid pattern/],
    [`echo "one-entry"; exit 1`, /did not answer/],
    ['nonexistent-command-zz', /did not answer/],
  ];
  for (const [cmd, re] of cases) stopped(w.hook({ SPILLPROOF_PRIVATE_LIST_COMMAND: cmd }), re);
  // Slow: the wait is cut, and the push stops at once after it.
  stopped(w.hook({ SPILLPROOF_PRIVATE_LIST_COMMAND: 'sleep 30', SPILLPROOF_LIST_TIMEOUT_MS: '700' }), /did not answer/);
});

test('the list refused by GitHub, or from a missing file or private repository, stops the push', () => {
  const w = world();
  const gh = stub('echo "HTTP 403" >&2; exit 1'); const ghDir = path.join(gh.dir, 'bin'); fs.mkdirSync(ghDir); fs.renameSync(gh.file, path.join(ghDir, 'gh'));
  fs.mkdirSync(path.join(w.home, '.spillproof'), { recursive: true });
  const cfg = path.join(w.home, '.spillproof', 'config.json');
  const withSource = (s) => { fs.writeFileSync(cfg, JSON.stringify({ privateSources: [s] })); return { SPILLPROOF_PRIVATE_LIST_COMMAND: '', SPILLPROOF_CONFIG: cfg, PATH: `${ghDir}:${process.env.PATH}` }; };
  stopped(w.hook(withSource({ type: 'repo', repo: 'someone/lists', path: 'words.txt' })), /private list source .* cannot be read/);
  stopped(w.hook(withSource({ type: 'file', path: path.join(w.home, 'none.txt') })), /cannot be read/);
  const empty = path.join(w.home, 'empty.txt'); fs.writeFileSync(empty, '# nothing\n');
  stopped(w.hook(withSource({ type: 'file', path: empty })), /is empty/);
});

// ---- the network
test('no network, or a remote that never answers: the push stops', async () => {
  const w = world();
  stopped(w.hook({}, 'http://127.0.0.1:9/none.git'), /the remote did not answer/);
  const server = net.createServer(() => { /* takes the call and says nothing */ });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/hang.git`;
  const r = await new Promise((resolve) => {
    const t = Date.now();
    const c = spawn('sh', [w.hookFile, 'origin', url], { cwd: w.work, env: { ...w.env, SPILLPROOF_REMOTE_TIMEOUT_MS: '1500' } });
    let err = ''; c.stderr.on('data', (d) => { err += d; }); c.stdin.end(w.lines);
    c.on('close', (status) => resolve({ status, stderr: err, ms: Date.now() - t }));
  });
  server.close();
  stopped(r, /the remote did not answer/);
});

// ---- gitleaks
test('gitleaks missing, old, crashing or hanging: the push stops', () => {
  const w = world();
  stopped(w.hook({ SPILLPROOF_GITLEAKS: '/nonexistent/gitleaks' }), /gitleaks not found/);
  const old = stub('echo "Error: unknown flag: --ignore-gitleaks-allow" >&2; exit 1');
  stopped(w.hook({ SPILLPROOF_GITLEAKS: old.file }), /gitleaks at .* failed to run \(exit status 1\); install a current gitleaks/);
  const crash = stub('kill -SEGV $$');
  stopped(w.hook({ SPILLPROOF_GITLEAKS: crash.file }), /failed to run \(killed by SIGSEGV/);
  const hang = stub('sleep 60');
  const r = w.hook({ SPILLPROOF_GITLEAKS: hang.file, SPILLPROOF_GITLEAKS_TIMEOUT_MS: '1200' });
  stopped(r, /failed to run \(it did not finish in time\)/);
  // It reads nothing: a stand-in that exits 0 with no report is no pass either way, so the real one still has to pass.
  assert.equal(w.hook({}).status, 0);
});

test('a scanner folder that is missing or half copied stops the push', () => {
  const w = world();
  const copy = path.join(mk('copy-'), 'sp');
  fs.mkdirSync(copy);
  for (const d of ['bin', 'src', 'rules']) fs.cpSync(path.join(ROOT, d), path.join(copy, d), { recursive: true });
  for (const f of ['policy.json', 'package.json']) fs.copyFileSync(path.join(ROOT, f), path.join(copy, f));
  const cli = path.join(copy, 'bin', 'spillproof.mjs');
  assert.equal(w.hook({ SPILLPROOF_CLI: cli }).status, 0);
  stopped(w.hook({ SPILLPROOF_CLI: path.join(copy, 'bin', 'gone.mjs') }), /SPILLPROOF_CLI must point/);
  fs.writeFileSync(path.join(copy, 'rules', 'public.toml'), '');
  stopped(w.hook({ SPILLPROOF_CLI: cli }), /the spillproof folder is not whole \(rules\/public.toml/);
  fs.writeFileSync(path.join(copy, 'rules', 'public.toml'), '[[rules\nid = ');
  stopped(w.hook({ SPILLPROOF_CLI: cli }), /gitleaks .*failed to run/);
  fs.copyFileSync(path.join(ROOT, 'rules', 'public.toml'), path.join(copy, 'rules', 'public.toml'));
  fs.rmSync(path.join(copy, 'src', 'push.mjs'));
  stopped(w.hook({ SPILLPROOF_CLI: cli }), /not whole \(src\/push.mjs/);
});

// ---- the machine
test('a full disk or a folder it cannot write stops the push with one line', () => {
  const w = world();
  stopped(w.hook({ TMPDIR: path.join(w.base, 'no-such-tmp') }), /the check could not finish \(ENOENT\)/);
  const file = path.join(w.base, 'a-file'); fs.writeFileSync(file, 'x');
  stopped(w.hook({ SPILLPROOF_FINDINGS_DIR: path.join(file, 'inside') }), /the check could not finish \(ENOTDIR\)/);
});

test('a shallow clone and a missing base commit stop the push', () => {
  const w = world();
  const shallow = path.join(w.base, 'shallow');
  assert.equal(spawnSync('git', ['clone', '-q', '--depth', '1', `file://${w.remote}`, shallow], { env: GIT_ENV }).status, 0);
  { const i = installHook(shallow); assert.ok(i.ok, i.message); }
  write(shallow, 'src/c.mjs', 'export const c = 3;\n'); commit(shallow, 'shallow work');
  const r = timed(() => spawnSync('sh', [path.join(shallow, '.git', 'hooks', 'pre-push'), 'origin', w.remote], { cwd: shallow, env: w.env, encoding: 'utf8', input: line('refs/heads/main', rev(shallow), rev(shallow, 'origin/main')) }));
  stopped(r, /this clone is shallow.*git fetch --unshallow/);
  // CI mode: a base commit the clone lacks.
  const ci = timed(() => spawnSync(process.execPath, [BIN, '--ci', '--base', 'a'.repeat(40), w.work], { cwd: w.work, env: GIT_ENV, encoding: 'utf8' }));
  stopped(ci, /the base commit of this change is not in the clone: fetch the whole history/);
});

test('a push of 10,000 files ends in time, and two pushes at once both end', () => {
  const w = world();
  const parts = []; const body = 'export const v = 1;\n';
  parts.push('commit refs/heads/big', `author ${OK_ID.name} <${OK_ID.email}> 1700000000 +0000`, `committer ${OK_ID.name} <${OK_ID.email}> 1700000000 +0000`, 'data 3', 'big', `from ${rev(w.work)}`);
  for (let i = 0; i < 10000; i++) parts.push(`M 644 inline many/f${i}.mjs`, `data ${body.length}`, body);
  const fi = spawnSync('git', ['-C', w.work, 'fast-import', '--quiet'], { input: `${parts.join('\n')}\n`, encoding: 'utf8', env: GIT_ENV, maxBuffer: 1 << 28 });
  assert.equal(fi.status, 0, fi.stderr);
  const big = line('refs/heads/big', rev(w.work, 'big'), rev(w.work, 'origin/main'));
  const r = w.hook({}, w.remote, big);
  assert.ok(r.ms < MINUTE, `took ${r.ms} ms`);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /2 new commits scanned, clean/);
  // Two at once: neither hangs, both end with a clear answer, and the record of what passed stays readable.
  const w2 = world();
  const run = () => new Promise((resolve) => {
    const c = spawn('sh', [w2.hookFile, 'origin', w2.remote], { cwd: w2.work, env: w2.env }); let err = ''; c.stderr.on('data', (d) => { err += d; }); c.stdin.end(w2.lines);
    c.on('close', (status) => resolve({ status, stderr: err }));
  });
  return Promise.all([run(), run()]).then((both) => {
    for (const x of both) { assert.equal(x.status, 0, x.stderr); assert.match(x.stderr, /new commit scanned, clean|nothing new/); }
    const cache = path.join(w2.home, '.spillproof', 'push-cache.json');
    if (fs.existsSync(cache)) JSON.parse(fs.readFileSync(cache, 'utf8'));
  });
});

// ---- what a refused push says
test('a refused push names the rule, file and line of each finding and never the found text', () => {
  const w = world();
  write(w.work, 'src/notes.mjs', `// first line\nexport const n = '${PRIVATE_WORD}';\n`);
  write(w.work, `docs/${PRIVATE_WORD}-plan.md`, 'plain text\n');
  commit(w.work, `a change about ${PRIVATE_WORD}`);
  const r = w.hook();
  assert.equal(r.status, 1);
  assert.match(r.stderr, /refused: private-word x\d+/);
  assert.match(r.stderr, /pre-push:   at private-word history:[0-9a-f]{8}:src\/notes\.mjs:2$/m);
  assert.match(r.stderr, /pre-push:   at private-word commit:[0-9a-f]{8}:1$/m);
  assert.ok(!r.stderr.includes(PRIVATE_WORD), 'the found text is printed');
  assert.match(r.stderr, /pre-push:   at private-word history:[0-9a-f]{8}:\(file name\)$/m);
});

test('the report of a result keeps rule, file and line, hides a name that is the finding, and cuts a long list', () => {
  const f = (rule, file, line = 0, named) => ({ rule, file, line, ...(named ? { named } : {}) });
  const found = [f('private-word', 'history:abcdef12:secret-name.md', 0, true), f('private-word', 'history:abcdef12:merged.md'), f('private-ip', 'history:abcdef12:secret-name.md', 3), f('private-word', 'branch:refs/heads/secret-name', 1), f('private-notes', 'history:abcdef12:MEMORY.md'), f('old-history', 'ref:refs/heads/x'), f('aws-access-token', 'history:abcdef12:a.mjs', 4)];
  const res = { faults: [], findings: redactNames(found), warnings: [], scanned: 1 };
  const t = pushReport(res).join('\n');
  assert.ok(!t.includes('secret-name'), t);
  assert.match(t, /at private-ip history:abcdef12:\(file name\):3/);
  assert.match(t, /at private-word branch:\(name\)$/m);
  assert.match(t, /at aws-access-token history:abcdef12:a\.mjs:4/);
  assert.match(t, /at private-notes history:abcdef12:MEMORY\.md/);
  assert.match(t, /at private-word history:abcdef12:merged\.md$/m);
  assert.match(t, /at old-history ref:refs\/heads\/x$/m);
  const many = pushReport({ ...res, findings: Array.from({ length: 250 }, (_, i) => f('private-ip', 'history:abcdef12:x.mjs', i + 1)) });
  assert.ok(many.some((l) => /and 50 more/.test(l)));
});

// ---- the commit check
test('of 50 usual commits in a row, all 50 are checked against a private list that takes about a second', async () => {
  const d = mk('commits-'); sh(d, ['init', '-q', '-b', 'main']);
  const list = path.join(d, '..', `list-${path.basename(d)}.txt`); fs.writeFileSync(list, `${PRIVATE_WORD}\n`);
  const env = { ...GIT_ENV, SPILLPROOF_PRIVATE_LIST_COMMAND: `sleep 1.2; cat '${list}'`, SPILLPROOF_NO_ACTIVITY: '1' };
  const one = (i) => new Promise((resolve) => {
    const f = path.join(mk('msg-'), 'MSG'); fs.writeFileSync(f, `change ${i} about ${PRIVATE_WORD}\n`);
    const c = spawn(process.execPath, [BIN, '--commit-msg', f, '--repo', d], { cwd: d, env }); let err = '';
    c.stderr.on('data', (x) => { err += x; }); c.on('close', (status) => resolve({ status, err }));
  });
  const all = [];
  for (let b = 0; b < 5; b++) all.push(...await Promise.all(Array.from({ length: 10 }, (_, i) => one(b * 10 + i))));
  assert.equal(all.length, 50);
  // A commit that was checked against the list is refused for its private word; one let through with a warning would exit 0.
  assert.equal(all.filter((r) => r.status === 1 && /private-word/.test(r.err) && !/warning/.test(r.err)).length, 50, JSON.stringify(all.filter((r) => r.status !== 1).slice(0, 2)));
});
