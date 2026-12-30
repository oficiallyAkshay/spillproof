// The session hook, the diff scan and the list builder's settings file. Every private word here is made up; no real list is read.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runDiff } from '../src/diffscan.mjs';
import { screenEvent, publishingCalls, splitCommands } from '../src/session.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, sh, GIT_ENV, fixturePack } from './helpers.mjs';

const WORD = 'zqxplantedword';
// The owner's command, in a test: it prints the made-up private word.
const list = () => { const f = path.join(mk('wl-'), 'list.txt'); fs.writeFileSync(f, `${WORD}\n`); return `cat '${f}'`; };
// A stand-in gitleaks: reports the made-up key shape (AKIA and 16 capitals or digits) unless it holds EXAMPLE, the way the real rules do.
const GL = (() => {
  const f = path.join(mk('gl-'), 'gitleaks');
  fs.writeFileSync(f, `#!${process.execPath}
const fs = require('fs'); const a = process.argv; const dir = a[a.indexOf('--source') + 1]; const out = [];
for (const n of fs.readdirSync(dir)) fs.readFileSync(dir + '/' + n, 'utf8').split('\\n').forEach((l, i) => { if (/AKIA[A-Z0-9]{16}/.test(l) && !l.includes('EXAMPLE')) out.push({ RuleID: 'aws-access-token', File: dir + '/' + n, StartLine: i + 1 }); if (process.env.GITLEAKS_CONFIG_TOML && l.toLowerCase().includes('zqxplantedword')) out.push({ RuleID: 'private-word', File: dir + '/' + n, StartLine: i + 1 }); });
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
  const env = { ...process.env, SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() };
  const diff = ['diff --git a/x.md b/x.md', '--- a/x.md', '+++ b/x.md', '@@ -1,3 +1,3 @@', ' one', `-old ${WORD}`, `+new ${WORD.toUpperCase()} here`, ' three', ''].join('\n');
  assert.deepEqual(runDiff(diff, { env }).findings, [{ rule: 'private-word', file: 'x.md', line: 2 }]);
  assert.deepEqual(runDiff(diff.replace(`+new ${WORD.toUpperCase()} here`, '+new text'), { env }).findings, []);
});

test('spillproof --diff refuses the planted word with rule, file and line, never the word; a clean diff passes; no list skips the word check', () => {
  const dir = repo({ file: 'docs/n.md', text: `line one\nsee ${WORD}\n` });
  const diff = sh(dir, ['log', '-p', '-1', '--format=']);
  const run = (env) => spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), '--diff', '-'], { input: diff, env: { PATH: process.env.PATH, HOME: mk('home-'), ...env }, encoding: 'utf8' });
  const bad = run({ SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() });
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /^private-word docs\/n\.md:2$/m);
  assert.ok(!bad.stdout.includes(WORD));
  const clean = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'spillproof.mjs'), '--diff', '-'], { input: '+++ b/a\n@@ -0,0 +1 @@\n+fine\n', env: { PATH: process.env.PATH, SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() }, encoding: 'utf8' });
  assert.equal(clean.status, 0, clean.stdout);
  const none = run({});
  assert.equal(none.status, 0);
});

test('session hook: a push whose new commit holds the planted word is refused with the reason, and the word is not shown', () => {
  const dir = repo({ file: 'src/a.mjs', text: `const a = 1;\n// ${WORD}\n` });
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() };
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

test('session hook: a setting that only ~/.spillproof/config.json holds is honoured, as the push check honours it', () => {
  const dir = repo({ file: 'src/a.mjs', text: `// ${WORD}\n` });
  const home = mk('home-'); fs.mkdirSync(path.join(home, '.spillproof'));
  const env = { HOME: home, SPILLPROOF_GITLEAKS: GL };
  // No setting anywhere: no private list, so the call is refused.
  assert.match(reasonOf(screenEvent(bash('git push origin main', dir), { SPILLPROOF_GITLEAKS: GL, HOME: mk('home-') })), /private list/);
  // The list command and the private repository are set only in the home folder's file: the list is read, and the private repository passes.
  fs.writeFileSync(path.join(home, '.spillproof', 'config.json'), JSON.stringify({ privateListCommand: list(), privateRepos: ['fake-owner/pubrepo'] }));
  assert.equal(screenEvent(bash('git push origin main', dir), env), null);
  fs.writeFileSync(path.join(home, '.spillproof', 'config.json'), JSON.stringify({ privateListCommand: list() }));
  assert.match(reasonOf(screenEvent(bash('git push origin main', dir), env)), /private-word in src\/a\.mjs:1/);
});

test('session hook: a clean push and a call that publishes nothing pass with no output', () => {
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() };
  assert.equal(screenEvent(bash('git push origin main', repo()), env), null);
  assert.equal(screenEvent(bash(`grep ${WORD} notes.md`, mk()), env), null);
  assert.equal(screenEvent(bash(`gh pr view 3 --comments`, mk()), env), null);
  assert.equal(screenEvent({ tool_name: 'Read', tool_input: { file_path: `/tmp/${WORD}` } }, env), null);
});

test('session hook: pull request text, a body file and a GitHub MCP write with the planted word are refused', () => {
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() };
  const dir = repo();
  assert.match(reasonOf(screenEvent(bash(`gh pr create --title "Add ${WORD}" --body ok`, dir), env)), /private-word in command:1/);
  fs.writeFileSync(path.join(dir, 'body.md'), `fine\nabout ${WORD}\n`);
  assert.match(reasonOf(screenEvent(bash('gh pr create --title t -F body.md', dir), env)), /private-word in body\.md:2/);
  assert.match(reasonOf(screenEvent(bash('gh pr comment 4 --body-file -', dir), env)), /standard input/);
  assert.match(reasonOf(screenEvent(bash(`gh api -X POST repos/o/r/issues -f title='${WORD}'`, dir), env)), /private-word/);
  // A folder whose origin is private still refuses a planted word sent to another repository.
  assert.match(reasonOf(screenEvent(bash(`gh api -X POST /repos/other/public/issues -f body='${WORD}'`, dir), env)), /private-word/);
  const mcp = (tool) => ({ tool_name: tool, tool_input: { owner: 'fake-owner', repo: 'pubrepo', title: 'x', body: `y ${WORD}` } });
  assert.match(reasonOf(screenEvent(mcp('mcp__github__create_issue'), env)), /private-word in tool-input:1/);
  assert.equal(screenEvent(mcp('mcp__github__get_issue'), env), null);
});

test('session hook: with no private list command a publishing call is refused, and other calls still pass', () => {
  const dir = repo();
  assert.match(reasonOf(screenEvent(bash('git push', dir), {})), /no command is set that gives the private list/);
  assert.match(reasonOf(screenEvent(bash('git push', dir), { SPILLPROOF_PRIVATE_LIST_COMMAND: 'exit 3' })), /did not answer/);
  assert.equal(screenEvent(bash('git status', dir), {}), null);
});

test('session hook: a repository the settings file names in privateRepos is not screened; an unreadable settings file refuses', () => {
  const dir = repo({ name: 'privrepo', text: `// ${WORD}\n` });
  const cfg = path.join(mk('cfg-'), 'config.json');
  fs.writeFileSync(cfg, JSON.stringify({ privateRepos: ['Fake-Owner/PrivRepo'] }));
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list(), SPILLPROOF_CONFIG: cfg };
  assert.equal(screenEvent(bash('git push origin main', dir), env), null);
  assert.equal(screenEvent(bash(`gh pr create --title ${WORD} --repo fake-owner/privrepo`, dir), env), null);
  assert.match(reasonOf(screenEvent(bash(`gh pr create --title ${WORD} --repo fake-owner/other`, dir), env)), /private-word/);
  assert.match(reasonOf(screenEvent(bash('git push', dir), { ...env, SPILLPROOF_CONFIG: path.join(mk(), 'missing.json') })), /settings file cannot be read/);
});

test('session hook: a folder whose origin is private still screens a gh api write to another repository, flags first', () => {
  const dir = repo({ name: 'privrepo', text: 'plain\n' });
  const cfg = path.join(mk('cfg-'), 'config.json');
  fs.writeFileSync(cfg, JSON.stringify({ privateRepos: ['fake-owner/privrepo'] }));
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list(), SPILLPROOF_CONFIG: cfg };
  assert.match(reasonOf(screenEvent(bash(`gh api -X POST /repos/other/public/issues -f body=${WORD}`, dir), env)), /private-word/);
  assert.match(reasonOf(screenEvent(bash(`gh api -X POST -f body=${WORD}`, dir), env)), /private-word/);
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
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() };
  const dir = repo();
  sh(dir, ['checkout', '-q', '-b', 'side']); fs.writeFileSync(path.join(dir, 'b.md'), `// ${WORD}\n`); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'side']);
  sh(dir, ['tag', '-a', 'v1', '-m', 'tagged']); sh(dir, ['checkout', '-q', 'main']);
  assert.equal(screenEvent(bash('git push origin main', dir), env), null);
  for (const flag of ['--all', '--mirror', '--tags']) assert.match(reasonOf(screenEvent(bash(`git push ${flag} origin`, dir), env)), /private-word in b\.md:1/, flag);
  assert.equal(screenEvent(bash('git push --delete origin side', dir), env), null);
});

test('session hook: a push behind env, sudo, time options or a shell -c string is screened', () => {
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() };
  const dir = repo({ text: `// ${WORD}\n` });
  for (const c of ['sudo -u root git push origin main', 'env -i X=1 git push origin main', 'time -p nice -n 5 git push origin main', "bash -c 'git push origin main'", `sh -lc "cd . && git push origin main"`, 'eval git push origin main']) {
    assert.match(reasonOf(screenEvent(bash(c, dir), env)), /private-word in src\/a\.mjs:1/, c);
  }
  assert.equal(screenEvent(bash("bash -c 'git status'", dir), env), null);
});

test('session hook: a settings file with an unknown key refuses the call', () => {
  const cfg = path.join(mk('cfg-'), 'config.json'); fs.writeFileSync(cfg, JSON.stringify({ privaterepos: ['x/y'] }));
  assert.match(reasonOf(screenEvent(bash('git push', repo()), { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list(), SPILLPROOF_CONFIG: cfg })), /unknown settings key\(s\): privaterepos/);
});

test('diff scan: an added line that starts with "++ " is screened at its own line, and later lines keep their numbers', () => {
  const env = { ...process.env, SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() };
  const diff = ['diff --git a/x.txt b/x.txt', '--- a/x.txt', '+++ b/x.txt', '@@ -1,0 +1,3 @@', '+one', `+++ ${WORD}`, `+${WORD}`, ''].join('\n');
  assert.deepEqual(runDiff(diff, { env }).findings.map((f) => [f.file, f.line]), [['x.txt', 2], ['x.txt', 3]]);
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
  const r = spawnSync(process.execPath, [path.join(ROOT, 'hooks', 'session-hook.mjs')], { input: JSON.stringify(bash('echo "$(git push origin main)"', dir)), env: { PATH: process.env.PATH, HOME: mk('home-'), SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() }, encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(reasonOf(JSON.parse(r.stdout)), /private-word in src\/a\.mjs:1/);
});

test('session hook: a made-up key in a pull request, an issue comment and a commit message to a public repository is refused by rule, never shown; dummies and private repositories pass', () => {
  const env = { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() };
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
  const why = reasonOf(screenEvent(bash('gh pr create --title t --body x', dir), { SPILLPROOF_GITLEAKS: '/nonexistent/gitleaks', SPILLPROOF_PRIVATE_LIST_COMMAND: list() }));
  assert.match(why, /gitleaks not found at \/nonexistent\/gitleaks.*key rules cannot run/);
  const t = Date.now();
  screenEvent(bash(`gh pr create --title t --body "${'plain words '.repeat(500)}"`, dir), { SPILLPROOF_GITLEAKS: GL, SPILLPROOF_PRIVATE_LIST_COMMAND: list() });
  assert.ok(Date.now() - t < 1000);
});

test('session hook: publishing is classified by what it publishes, in every spelling', () => {
  const n = (c) => publishingCalls(c, '/tmp').length;
  assert.equal(n('git commit -am x'), 1);
  assert.equal(n('git commit -qam"x y"'), 1);
  assert.deepEqual(publishingCalls('git commit -aF notes.txt', '/tmp')[0].files, ['notes.txt']);
  assert.equal(n('busybox ash -c "git push"'), 1);
  assert.equal(n('hush -c "git push"'), 1);
  assert.equal(n('flock /tmp/l git push origin main'), 1);
  assert.equal(n('watch "git push"'), 1);
  assert.equal(n("su -c 'git push' someone"), 1);
  assert.equal(n('find . -exec git push {} \;'), 1);
  assert.equal(n('parallel git push ::: origin'), 1);
  assert.equal(n('echo git push'), 0);
  assert.equal(n('git status'), 0);
  // A gist goes to an account, not the folder's origin; its files are read.
  const g = publishingCalls('gh gist create a.txt b.txt', '/tmp')[0];
  assert.equal(g.repo, '-'); assert.deepEqual(g.files, ['a.txt', 'b.txt']);
  assert.equal(publishingCalls('gh api repos/other-owner/other-repo/issues -f title=x', '/tmp')[0].repo, 'other-owner/other-repo');
  assert.equal(publishingCalls('gh api gists -f x=1', '/tmp')[0].repo, '-');
  assert.equal(publishingCalls('gh api -X POST /repos/o/r/issues -f t=x', '/tmp')[0].repo, 'o/r');
  assert.equal(publishingCalls('gh api --method PATCH repos/o/r/pulls/1 -f body=x', '/tmp')[0].repo, 'o/r');
  assert.equal(publishingCalls("gh api -H 'Accept: a' repos/o/r/issues -f t=x", '/tmp')[0].repo, 'o/r');
  assert.equal(publishingCalls('gh api -X POST gists -f x=1', '/tmp')[0].repo, '-');
  assert.equal(publishingCalls('gh api -X POST user/repos -f x=1', '/tmp')[0].repo, '-');
});
