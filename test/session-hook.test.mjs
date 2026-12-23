// The session hook, the diff scan and the list builder's settings file. Every private word here is made up; no real list is read.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { writeWordlist, loadWordlist, lineHits } from '../src/wordlist.mjs';
import { loadScreen, scanDiff } from '../src/diffscan.mjs';
import { screenEvent, publishingCalls, splitCommands } from '../src/session.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, sh, GIT_ENV, fixturePack } from './helpers.mjs';

const WORD = 'zqxplantedword';
const list = () => { const f = path.join(mk('wl-'), 'w.hashes'); writeWordlist(f, 'cc'.repeat(16), [WORD]); return f; };
// A stand-in gitleaks: reports the made-up key shape (AKIA and 16 capitals or digits) unless it holds EXAMPLE, the way the real rules do.
const GL = (() => {
  const f = path.join(mk('gl-'), 'gitleaks');
  fs.writeFileSync(f, `#!${process.execPath}
const fs = require('fs'); const a = process.argv; const dir = a[a.indexOf('--source') + 1]; const out = [];
for (const n of fs.readdirSync(dir)) fs.readFileSync(dir + '/' + n, 'utf8').split('\\n').forEach((l, i) => { if (/AKIA[A-Z0-9]{16}/.test(l) && !l.includes('EXAMPLE')) out.push({ RuleID: 'aws-access-token', File: dir + '/' + n, StartLine: i + 1 }); });
fs.writeFileSync(a[a.indexOf('--report-path') + 1], JSON.stringify(out));
`);
  fs.chmodSync(f, 0o755); return f;
})();
const KEY = ['AKIA', 'QWERTYUIOP', 'ASDFGH'].join('');   // made up, built from pieces
const reasonOf = (out) => out && out.hookSpecificOutput.permissionDecision === 'deny' ? out.hookSpecificOutput.permissionDecisionReason : null;

// A repository with a bare origin at <tmp>/fake-owner/<name>.git, its main pushed, and one new commit on top.
function repo({ name = 'pubrepo', file = 'src/a.mjs', text = 'const a = 1;\n', message = 'add a' } = {}) {
  const base = mk('sess-'); const origin = path.join(base, 'fake-owner', `${name}.git`); const dir = path.join(base, 'work');
  fs.mkdirSync(origin, { recursive: true }); sh(origin, ['init', '-q', '--bare', '-b', 'main']);
  fs.mkdirSync(dir); sh(dir, ['init', '-q', '-b', 'main']); sh(dir, ['remote', 'add', 'origin', origin]);
  fs.writeFileSync(path.join(dir, 'README.md'), 'hello\n'); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'start']); sh(dir, ['push', '-q', 'origin', 'main']);
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', message]);
  return dir;
}
const bash = (command, cwd) => ({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, cwd });

test('diff scan: a planted word on an added line is found at its new line number; removed and context lines pass', () => {
  const screen = loadScreen({ wordlist: list() });
  const diff = ['diff --git a/x.md b/x.md', '--- a/x.md', '+++ b/x.md', '@@ -1,3 +1,3 @@', ' one', `-old ${WORD}`, `+new ${WORD.toUpperCase()} here`, ' three', ''].join('\n');
  assert.deepEqual(scanDiff(screen, diff), [{ rule: 'private-word', file: 'x.md', line: 2 }]);
  assert.deepEqual(scanDiff(screen, diff.replace(`+new ${WORD.toUpperCase()} here`, '+new text')), []);
  const named = ['--- /dev/null', `+++ b/docs/${WORD}.md`, '@@ -0,0 +1 @@', '+fine', ''].join('\n');
  assert.deepEqual(scanDiff(screen, named), [{ rule: 'private-word', file: `docs/${WORD}.md`, line: 0 }]);
});

test('spillproof --diff refuses the planted word with rule, file and line, never the word; a clean diff passes; no list fails', () => {
  const dir = repo({ file: 'docs/n.md', text: `line one\nsee ${WORD}\n` });
  const diff = sh(dir, ['log', '-p', '-1', '--format=']);
  const run = (env) => spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), '--diff', '-'], { input: diff, env: { PATH: process.env.PATH, HOME: mk('home-'), ...env }, encoding: 'utf8' });
  const bad = run({ SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list() });
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /^private-word docs\/n\.md:2$/m);
  assert.ok(!bad.stdout.includes(WORD));
  const clean = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), '--diff', '-'], { input: '+++ b/a\n@@ -0,0 +1 @@\n+fine\n', env: { PATH: process.env.PATH, SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list() }, encoding: 'utf8' });
  assert.equal(clean.status, 0, clean.stdout);
  const none = run({});
  assert.equal(none.status, 1);
  assert.match(none.stdout, /^wordlist-missing wordlist:0$/m);
});

test('session hook: a push whose new commit holds the planted word is refused with the reason, and the word is not shown', () => {
  const dir = repo({ file: 'src/a.mjs', text: `const a = 1;\n// ${WORD}\n` });
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list() };
  const why = reasonOf(screenEvent(bash('git push origin main', dir), env));
  assert.ok(why, 'refused');
  assert.match(why, /private-word in src\/a\.mjs:2/);
  assert.ok(!why.toLowerCase().includes(WORD));
  // The same push through the installed hook script.
  const r = spawnSync(process.execPath, [path.join(ROOT, 'hooks', 'session-hook.mjs')], { input: JSON.stringify(bash('cd . && git push', dir)), env: { PATH: process.env.PATH, HOME: mk('home-'), ...env }, encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(reasonOf(JSON.parse(r.stdout)), /private-word in src\/a\.mjs:2/);
  // In a commit message or the author's name, the push is refused too.
  assert.match(reasonOf(screenEvent(bash('git push', repo({ message: `fix ${WORD}` })), env)), /private-word in commit:[0-9a-f]{8}:3/);
  // Already on the remote: nothing new to publish.
  sh(dir, ['push', '-q', 'origin', 'main']);
  assert.equal(screenEvent(bash('git push origin main', dir), env), null);
});

test('session hook: a clean push and a call that publishes nothing pass with no output', () => {
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list() };
  assert.equal(screenEvent(bash('git push origin main', repo()), env), null);
  assert.equal(screenEvent(bash(`grep ${WORD} notes.md`, mk()), env), null);
  assert.equal(screenEvent(bash(`gh pr view 3 --comments`, mk()), env), null);
  assert.equal(screenEvent({ tool_name: 'Read', tool_input: { file_path: `/tmp/${WORD}` } }, env), null);
});

test('session hook: pull request text, a body file and a GitHub MCP write with the planted word are refused', () => {
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list() };
  const dir = repo();
  assert.match(reasonOf(screenEvent(bash(`gh pr create --title "Add ${WORD}" --body ok`, dir), env)), /private-word in command:1/);
  fs.writeFileSync(path.join(dir, 'body.md'), `fine\nabout ${WORD}\n`);
  assert.match(reasonOf(screenEvent(bash('gh pr create --title t -F body.md', dir), env)), /private-word in body\.md:2/);
  assert.match(reasonOf(screenEvent(bash('gh pr comment 4 --body-file -', dir), env)), /standard input/);
  assert.match(reasonOf(screenEvent(bash(`gh api -X POST repos/o/r/issues -f title='${WORD}'`, dir), env)), /private-word/);
  const mcp = (tool) => ({ tool_name: tool, tool_input: { owner: 'fake-owner', repo: 'pubrepo', title: 'x', body: `y ${WORD}` } });
  assert.match(reasonOf(screenEvent(mcp('mcp__github__create_issue'), env)), /private-word in tool-input:1/);
  assert.equal(screenEvent(mcp('mcp__github__get_issue'), env), null);
});

test('session hook: with no word list a publishing call is refused, and other calls still pass', () => {
  const dir = repo();
  assert.match(reasonOf(screenEvent(bash('git push', dir), {})), /private word list is missing/);
  assert.match(reasonOf(screenEvent(bash('git push', dir), { SPILLPROOF_WORDLIST: path.join(mk(), 'none.hashes') })), /private word list is missing/);
  assert.equal(screenEvent(bash('git status', dir), {}), null);
});

test('session hook: a repository the settings file names in privateRepos is not screened; an unreadable settings file refuses', () => {
  const dir = repo({ name: 'privrepo', text: `// ${WORD}\n` });
  const cfg = path.join(mk('cfg-'), 'config.json');
  fs.writeFileSync(cfg, JSON.stringify({ privateRepos: ['Fake-Owner/PrivRepo'] }));
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list(), SPILLPROOF_CONFIG: cfg };
  assert.equal(screenEvent(bash('git push origin main', dir), env), null);
  assert.equal(screenEvent(bash(`gh pr create --title ${WORD} --repo fake-owner/privrepo`, dir), env), null);
  assert.match(reasonOf(screenEvent(bash(`gh pr create --title ${WORD} --repo fake-owner/other`, dir), env)), /private-word/);
  assert.match(reasonOf(screenEvent(bash('git push', dir), { ...env, SPILLPROOF_CONFIG: path.join(mk(), 'missing.json') })), /settings file cannot be read/);
});

test('command reading: quotes, separators, prefixes and git -C are read as the shell reads them', () => {
  assert.deepEqual(splitCommands(`a "b c" 'd;e' f\\ g; h | i`), [['a', 'b c', 'd;e', 'f g'], ['h'], ['i']]);
  const calls = publishingCalls('cd x && GIT_TRACE=1 git -C sub push --force up a:b; gh issue list; env GH_REPO=o/r gh issue create -t x', '/w');
  assert.deepEqual(calls.map((c) => [c.kind, c.dir, c.remote ?? c.repo, c.refs]), [['push', '/w/sub', 'up', ['a:b']], ['gh', '/w', 'o/r', undefined]]);
});

test('command reading: a push or write wrapped in a shell, eval or a block is still a publishing call', () => {
  const kinds = (cmd) => publishingCalls(cmd, '/w').map((c) => c.kind);
  assert.deepEqual(kinds('bash -c "git push origin main"'), ['push']);
  assert.deepEqual(kinds('sh -c "gh pr create --body x"'), ['gh']);
  assert.deepEqual(kinds('zsh -lc "cd a; git push"'), ['push']);
  assert.deepEqual(kinds('eval "git push"'), ['push']);
  assert.deepEqual(kinds('if true; then git push; fi'), ['push']);
  assert.deepEqual(kinds('while true; do gh issue create -b x; done'), ['gh']);
  assert.deepEqual(kinds('{ git push; }'), ['push']);
  assert.deepEqual(kinds('xargs -I{} gh issue create -b {}'), ['gh']);
  assert.deepEqual(kinds('xargs -n 1 git push'), ['push']);
  assert.deepEqual(kinds('bash -c "git status"; bash script.sh; eval "ls"'), []);
});

test('session hook: --all, --mirror and --tags screen every ref they send; a delete sends nothing', () => {
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list() };
  const dir = repo();
  sh(dir, ['checkout', '-q', '-b', 'side']); fs.writeFileSync(path.join(dir, 'b.md'), `// ${WORD}\n`); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'side']);
  sh(dir, ['tag', '-a', 'v1', '-m', 'tagged']); sh(dir, ['checkout', '-q', 'main']);
  assert.equal(screenEvent(bash('git push origin main', dir), env), null);
  for (const flag of ['--all', '--mirror', '--tags']) assert.match(reasonOf(screenEvent(bash(`git push ${flag} origin`, dir), env)), /private-word in b\.md:1/, flag);
  assert.equal(screenEvent(bash('git push --delete origin side', dir), env), null);
});

test('session hook: a push behind env, sudo, time options or a shell -c string is screened', () => {
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list() };
  const dir = repo({ text: `// ${WORD}\n` });
  for (const c of ['sudo -u root git push origin main', 'env -i X=1 git push origin main', 'time -p nice -n 5 git push origin main', "bash -c 'git push origin main'", `sh -lc "cd . && git push origin main"`, 'eval git push origin main']) {
    assert.match(reasonOf(screenEvent(bash(c, dir), env)), /private-word in src\/a\.mjs:1/, c);
  }
  assert.equal(screenEvent(bash("bash -c 'git status'", dir), env), null);
});

test('session hook: a settings file with an unknown key refuses the call', () => {
  const cfg = path.join(mk('cfg-'), 'config.json'); fs.writeFileSync(cfg, JSON.stringify({ privaterepos: ['x/y'] }));
  assert.match(reasonOf(screenEvent(bash('git push', repo()), { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list(), SPILLPROOF_CONFIG: cfg })), /unknown settings key\(s\): privaterepos/);
});

test('list builder: the settings file names the sources, and the list holds their words', () => {
  const base = mk('set-'); fs.mkdirSync(path.join(base, 'repos', 'zqxsettingsrepo'), { recursive: true });
  fs.writeFileSync(path.join(base, 'extra.txt'), 'Zqxextra Termword\n');
  fs.writeFileSync(path.join(base, 'settings.json'), JSON.stringify({ out: 'list.hashes', reposRoot: 'repos', extraFiles: ['extra.txt'] }));
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--config', path.join(base, 'settings.json')], { env: { ...GIT_ENV, HOME: mk('home-') }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout.trim(), /^wordlist written: count=\d+ files=\d+$/);
  const l = loadWordlist(path.join(base, 'list.hashes'));
  assert.ok(lineHits(l, 'see zqxsettingsrepo'));
  assert.ok(lineHits(l, 'zqxextra termword'));
  assert.deepEqual(fs.readdirSync(base).filter((f) => f.endsWith('.tmp')), []);
});

test('list builder: a named source that cannot be read, or an unknown key, writes nothing and leaves the old list whole', () => {
  const base = mk('set-'); const out = path.join(base, 'list.hashes');
  writeWordlist(out, 'dd'.repeat(16), [WORD]);
  const before = fs.readFileSync(out, 'utf8');
  const build = (settings) => {
    fs.writeFileSync(path.join(base, 'settings.json'), JSON.stringify({ out: 'list.hashes', ...settings }));
    return spawnSync(process.execPath, [path.join(ROOT, 'bin', 'build-wordlist.mjs'), '--config', path.join(base, 'settings.json')], { env: { ...GIT_ENV, HOME: mk('home-') }, encoding: 'utf8' });
  };
  for (const [settings, code, msg] of [
    [{ extraFiles: ['missing.txt'] }, 2, /the extra file .*missing.txt cannot be read/],
    [{ reposRoot: 'no-such-folder' }, 2, /the repos root .*no-such-folder cannot be read/],
    [{ clonesFile: 'no-clones.txt' }, 2, /the clones file .*no-clones.txt cannot be read/],
    [{ clones: ['.'] }, 2, /not a git repository/],
    [{ dict: 'no-dict.txt' }, 2, /the dictionary .*no-dict.txt cannot be read/],
    [{ extrafiles: ['x'] }, 2, /unknown settings key: extrafiles/],
  ]) {
    const r = build(settings);
    assert.equal(r.status, code, JSON.stringify(settings));
    assert.match(r.stderr, msg);
    assert.equal(fs.readFileSync(out, 'utf8'), before);
  }
  assert.deepEqual(fs.readdirSync(base).sort(), ['list.hashes', 'settings.json']);
});

// A private list named by the builder's settings file, built from one extra file. Ages are set by hand, so no test waits.
function builtList() {
  const base = mk('stale-'); const extra = path.join(base, 'extra.txt'); const out = path.join(base, 'list.hashes');
  const settings = path.join(base, 'build.json'); const config = path.join(base, 'config.json');
  fs.writeFileSync(extra, `${WORD}\n`);
  fs.writeFileSync(settings, JSON.stringify({ out: 'list.hashes', extraFiles: ['extra.txt'] }));
  fs.writeFileSync(config, JSON.stringify({ wordlistSettings: 'build.json' }));
  writeWordlist(out, 'ee'.repeat(16), [WORD]);
  const old = new Date(Date.now() - 60_000);
  fs.utimesSync(extra, old, old); fs.utimesSync(settings, old, old);
  return { base, extra, out, settings, config };
}

test('a missing, empty or stale private list refuses the session hook, the diff scan and the gate, each with its reason', () => {
  const dir = repo();
  const cases = [
    ['fresh', () => {}, null, null],
    ['missing', (s) => fs.rmSync(s.out), 'wordlist-missing', /missing or unreadable/],
    ['empty', (s) => writeWordlist(s.out, 'ee'.repeat(16), []), 'wordlist-empty', /holds no words/],
    ['stale', (s) => { const now = new Date(Date.now() + 60_000); fs.utimesSync(s.extra, now, now); }, 'wordlist-stale', /older than its sources/],
    ['source gone', (s) => fs.rmSync(s.extra), 'wordlist-stale', /source of the private word list cannot be read/],
  ];
  for (const [name, spoil, rule, why] of cases) {
    const s = builtList(); spoil(s);
    const hook = reasonOf(screenEvent(bash('git push origin main', dir), { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_CONFIG: s.config }));
    const screen = loadScreen({ wordlistSettings: s.settings, env: {} });
    const gate = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), '--diff', '-', '--config', s.config], { input: '+++ b/a\n@@ -0,0 +1 @@\n+fine\n', env: { PATH: process.env.PATH, HOME: mk('home-') }, encoding: 'utf8' });
    if (!rule) {
      assert.equal(hook, null, name); assert.deepEqual(screen.problems, [], name); assert.equal(gate.status, 0, gate.stdout);
      continue;
    }
    assert.match(hook, new RegExp(`^spillproof refused this call: ${rule}: `), name); assert.match(hook, why, name);
    assert.equal(screen.problems[0].rule, rule, name);
    assert.equal(gate.status, 1, name); assert.match(gate.stdout, new RegExp(`^${rule} wordlist:0$`, 'm'), name); assert.match(gate.stdout, why, name);
    assert.ok(!hook.includes(s.base) && !gate.stdout.includes(s.base), `${name}: no path shown`);
  }
});

test('the tree gate refuses an empty or stale list even with --allow-no-wordlist, which skips only a missing one', async () => {
  const { runGate } = await import('../src/gate.mjs');
  const tree = path.join(ROOT, 'fixtures', 'clean', 'tree');
  const run = (s, extra = {}) => runGate(tree, { skipSelfCheck: true, findingsDir: mk('find-'), wordlistSettings: s.settings, packList: fixturePack, ...extra });
  const stale = builtList(); const now = new Date(Date.now() + 60_000); fs.utimesSync(stale.extra, now, now);
  const r = run(stale, { allowNoWordlist: true });
  assert.ok(r.findings.some((f) => f.rule === 'wordlist-stale' && f.file === 'wordlist'), JSON.stringify(r.findings));
  const empty = builtList(); writeWordlist(empty.out, 'ee'.repeat(16), []);
  assert.ok(run(empty, { allowNoWordlist: true }).findings.some((f) => f.rule === 'wordlist-empty'));
  const gone = builtList(); fs.rmSync(gone.out);
  const skipped = run(gone, { allowNoWordlist: true });
  assert.ok(!skipped.findings.some((f) => /^wordlist-/.test(f.rule)), JSON.stringify(skipped.findings));
  assert.ok(skipped.notes.some((n) => /word check skipped/.test(n)));
  assert.ok(!run(builtList()).findings.some((f) => /^wordlist-/.test(f.rule)));
});

test('diff scan: an added line that starts with "++ " is screened at its own line, and later lines keep their numbers', () => {
  const screen = loadScreen({ wordlist: list() });
  const diff = ['diff --git a/x.txt b/x.txt', '--- a/x.txt', '+++ b/x.txt', '@@ -1,0 +1,3 @@', '+one', `+++ ${WORD}`, `+${WORD}`, ''].join('\n');
  assert.deepEqual(scanDiff(screen, diff).map((f) => [f.file, f.line]), [['x.txt', 2], ['x.txt', 3]]);
});

test('session hook: pushes hidden in quoted substitutions, env -S, timeout and busybox wrappers are found', () => {
  for (const cmd of ['echo "$(git push)"', 'echo "`git push`"', 'env -S "git push"', 'timeout 5 git push', 'busybox sh -c "git push"', 'busybox timeout 5 git push', 'busybox env git push', 'busybox nohup git push', 'busybox busybox env git push', 'timeout -s KILL 5 git push', 'setsid stdbuf -oL git push', 'echo "a $(echo "$(git push)")"']) {
    assert.ok(publishingCalls(cmd, '/tmp').some((c) => c.kind === 'push'), cmd);
  }
  assert.equal(publishingCalls('echo "$(git status)" "`date`"', '/tmp').length, 0);
  assert.equal(publishingCalls('timeout 5 git status', '/tmp').length, 0);
});

test('session hook: a push hidden in a quoted substitution is refused through the hook script', () => {
  const dir = repo({ file: 'src/a.mjs', text: `// ${WORD}\n` });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'hooks', 'session-hook.mjs')], { input: JSON.stringify(bash('echo "$(git push origin main)"', dir)), env: { PATH: process.env.PATH, HOME: mk('home-'), SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list() }, encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(reasonOf(JSON.parse(r.stdout)), /private-word in src\/a\.mjs:1/);
});

test('session hook: a made-up key in a pull request, an issue comment and a commit message to a public repository is refused by rule, never shown; dummies and private repositories pass', () => {
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list() };
  const dir = repo();
  for (const c of [`gh pr create --title t --body "token ${KEY}"`, `gh issue comment 4 --body "see ${KEY}"`, `git commit -m "add ${KEY}"`]) {
    const why = reasonOf(screenEvent(bash(c, dir), env));
    assert.match(why, /aws-access-token in (command|message):1/, c);
    assert.ok(!why.includes(KEY), c);
  }
  fs.writeFileSync(path.join(dir, 'm.txt'), `a\n${KEY}\n`);
  assert.match(reasonOf(screenEvent(bash('git commit -F m.txt', dir), env)), /aws-access-token in m\.txt:2/);
  assert.match(reasonOf(screenEvent({ tool_name: 'mcp__github__add_issue_comment', tool_input: { owner: 'fake-owner', repo: 'pubrepo', body: KEY } }, env)), /aws-access-token in tool-input:1/);
  const dummy = ['AKIA', 'IOSFODNN7', 'EXAMPLE'].join('');
  for (const c of [`gh pr create --title t --body "dummy ${dummy}"`, `gh issue comment 4 --body "x"`, `git commit -m "add ${dummy}"`, 'git commit -m "plain message"']) assert.equal(screenEvent(bash(c, dir), env), null, c);
  const cfg = path.join(mk('cfg-'), 'c.json'); fs.writeFileSync(cfg, JSON.stringify({ privateRepos: ['fake-owner/pubrepo'] }));
  assert.equal(screenEvent(bash(`gh pr create --title t --body "${KEY}" --repo fake-owner/pubrepo`, dir), { ...env, SPILLPROOF_CONFIG: cfg }), null);
});

test('session hook: a missing gitleaks refuses a publishing call with the fault, and the key check takes well under a second', () => {
  const dir = repo();
  const why = reasonOf(screenEvent(bash('gh pr create --title t --body x', dir), { SPILLPROOF_GITLEAKS: '/nonexistent/gitleaks', SPILLPROOF_WORDLIST: list() }));
  assert.match(why, /gitleaks not found at \/nonexistent\/gitleaks.*key rules cannot run/);
  const t = Date.now();
  screenEvent(bash(`gh pr create --title t --body "${'plain words '.repeat(500)}"`, dir), { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_WORDLIST: list() });
  assert.ok(Date.now() - t < 1000);
});
