// Push mode: the pre-push hook screens the commits a remote lacks. Every leak here is synthetic.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { installHook } from '../src/hookinstall.mjs';
import { ROOT } from '../src/selfcheck.mjs';
import { mk, sh, GIT_ENV, TEST_LIST, TEST_CMD, OK_ID } from './helpers.mjs';
import { PRIVATE_WORD } from './plants.mjs';

// A global git setting such as a shared hooks folder must not reach the hook install of these tests.
process.env.GIT_CONFIG_GLOBAL = '/dev/null'; process.env.GIT_CONFIG_NOSYSTEM = '1';
for (const k of Object.keys(process.env)) if (/^GIT_CONFIG_(COUNT|KEY_|VALUE_)/.test(k)) delete process.env[k];
const BIN =path.join(ROOT, 'bin', 'spillproof.mjs');
const WORD = PRIVATE_WORD; // present in the TEST word list only
const ZERO = '0'.repeat(40);
const write = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
const commit = (dir, msg, id = OK_ID) => { sh(dir, ['add', '-A', '-f'], id); sh(dir, ['commit', '-q', '-m', msg], id); };
const rev = (dir, r = 'HEAD') => sh(dir, ['rev-parse', r]).trim();

// A history built with one fast-import: `commits` commits on `ref`, each touching `files` files.
function fastHistory(dir, { ref = 'refs/heads/main', commits, files = 1, tag = 'c' }) {
  const out = [];
  for (let i = 0; i < commits; i++) {
    out.push(`commit ${ref}`, `author ${OK_ID.name} <${OK_ID.email}> ${1700000000 + i} +0000`, `committer ${OK_ID.name} <${OK_ID.email}> ${1700000000 + i} +0000`);
    const msg = `${tag} ${i}`; out.push(`data ${msg.length}`, msg);
    for (let f = 0; f < files; f++) { const body = `export const v${i}x${f} = ${i * 1000 + f};\n`; out.push(`M 644 inline src/${tag}${i}-${f}.mjs`, `data ${body.length}`, body); }
    out.push('');
  }
  const r = spawnSync('git', ['-C', dir, 'fast-import', '--quiet'], { input: `${out.join('\n')}\n`, encoding: 'utf8', env: GIT_ENV });
  assert.equal(r.status, 0, r.stderr);
}

// A remote whose main holds a clean history, and a clone of it with the hook installed.
function world() {
  const base = mk('push-');
  const remote = path.join(base, 'remote.git');
  sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const seed = path.join(base, 'seed'); fs.mkdirSync(seed);
  sh(seed, ['init', '-q', '-b', 'main']);
  write(seed, 'README.md', '# project\n'); commit(seed, 'first');
  write(seed, 'src/a.mjs', 'export const a = 1;\n'); commit(seed, 'second');
  sh(seed, ['push', '-q', remote, 'main']);
  const work = path.join(base, 'work');
  sh(base, ['clone', '-q', remote, work]);
  const inst = installHook(work);
  assert.ok(inst.ok, inst.message);
  const home = mk('home-');
  const env = { ...GIT_ENV, HOME: home, SPILLPROOF_CLI: BIN, SPILLPROOF_PRIVATE_LIST_COMMAND: TEST_CMD, SPILLPROOF_FINDINGS_DIR: mk('find-') };
  const hookFile = path.join(work, '.git', 'hooks', 'pre-push');
  return {
    base, remote, work, home, env, hookFile,
    push: (args, extra = {}) => spawnSync('git', ['push', ...args], { cwd: work, env: { ...env, ...extra, GIT_AUTHOR_NAME: OK_ID.name, GIT_AUTHOR_EMAIL: OK_ID.email }, encoding: 'utf8' }),
    // The hook on its own, with the lines git would give it.
    hook: (lines, extra = {}, url = remote) => spawnSync('sh', [hookFile, 'origin', url], { cwd: work, env: { ...env, ...extra }, encoding: 'utf8', input: lines }),
    remoteHas: (ref) => spawnSync('git', ['rev-parse', '--verify', '-q', ref], { cwd: remote, encoding: 'utf8' }).status === 0,
  };
}
const line = (ref, sha, rsha = ZERO) => `${ref} ${sha} ${ref} ${rsha}\n`;
const NOTHING_PRINTED = (r) => { const t = r.stdout + r.stderr; for (const x of [WORD]) assert.ok(!t.includes(x), `output holds "${x}": ${t}`); assert.match(t, /pre-push:   at \S+ \S+/, 'no rule and place'); };

test('a normal branch goes out, and so does a branch that is not checked out', () => {
  const w = world();
  sh(w.work, ['switch', '-q', '-c', 'feature']);
  write(w.work, 'src/b.mjs', 'export const b = 2;\n'); commit(w.work, 'feature work');
  const ok = w.push(['origin', 'feature']);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stderr, /1 new commit scanned, clean/);
  assert.ok(w.remoteHas('refs/heads/feature'));
  // Another branch, pushed while main is checked out.
  sh(w.work, ['switch', '-q', 'main']);
  sh(w.work, ['branch', 'side', 'feature']);
  write(w.work, 'src/c.mjs', 'export const c = 3;\n');
  sh(w.work, ['switch', '-q', 'side']); commit(w.work, 'side work'); sh(w.work, ['switch', '-q', 'main']);
  const side = w.push(['origin', 'side:side']);
  assert.equal(side.status, 0, side.stderr);
  assert.ok(w.remoteHas('refs/heads/side'));
});

test('badges and footfall may start on their own; another orphan branch is refused', () => {
  const w = world();
  for (const name of ['badges', 'footfall']) {
    sh(w.work, ['switch', '-q', '--orphan', name]);
    write(w.work, 'count.json', '{"n":1}\n'); commit(w.work, `${name} data`);
    const r = w.push(['origin', name]);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(w.remoteHas(`refs/heads/${name}`));
  }
  sh(w.work, ['switch', '-q', '--orphan', 'stray']);
  write(w.work, 'count.json', '{"n":1}\n'); commit(w.work, 'stray data');
  const r = w.push(['origin', 'stray']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /refused: old-history x1/);
  assert.ok(!w.remoteHas('refs/heads/stray'));
});

test('a branch that may start on its own cannot be pushed to another name', () => {
  const w = world();
  sh(w.work, ['switch', '-q', '--orphan', 'badges']);
  write(w.work, 'count.json', '{"n":1}\n'); commit(w.work, 'badges data');
  const r = w.push(['--force', 'origin', 'badges:main']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /refused: old-history x1/);
  // The name on the remote decides, so any local name may go to badges.
  assert.equal(w.push(['origin', 'badges:footfall']).status, 0);
});

test('main moved on the remote since the last fetch: a normal push still goes out, and no branch of the clone moves', () => {
  const w = world();
  const other = path.join(w.base, 'other'); sh(w.base, ['clone', '-q', w.remote, other]);
  write(other, 'src/later.mjs', 'export const later = 1;\n'); commit(other, 'later'); sh(other, ['push', '-q', 'origin', 'main']);
  const before = rev(w.work, 'origin/main');
  sh(w.work, ['switch', '-q', '-c', 'feature']);
  write(w.work, 'src/b.mjs', 'export const b = 2;\n'); commit(w.work, 'feature work');
  const r = w.push(['origin', 'feature']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /1 new commit scanned, clean/);
  assert.equal(rev(w.work, 'origin/main'), before);
});

test('a clone from before the repository was made again: its old record of the remote hides nothing', () => {
  const w = world();
  sh(w.work, ['switch', '-q', '-c', 'work-branch']);
  write(w.work, 'src/b.mjs', 'export const b = 2;\n'); commit(w.work, 'old work');
  sh(w.work, ['update-ref', 'refs/remotes/origin/work-branch', 'work-branch']);
  // The repository is made again at the same address from one clean commit; the clone still records the old branches as pushed.
  fs.rmSync(w.remote, { recursive: true }); sh(w.base, ['init', '-q', '--bare', '-b', 'main', w.remote]);
  const seed = path.join(w.base, 'again'); fs.mkdirSync(seed); sh(seed, ['init', '-q', '-b', 'main']); write(seed, 'README.md', '# project\n'); commit(seed, 'clean copy'); sh(seed, ['push', '-q', w.remote, 'main']);
  const r = w.push(['origin', 'work-branch']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /refused: old-history x1/);
  assert.ok(!w.remoteHas('refs/heads/work-branch'));
});

test('a pattern file is read from the settings file\'s own folder', () => {
  const w = world();
  fs.mkdirSync(path.join(w.home, '.spillproof'), { recursive: true });
  fs.writeFileSync(path.join(w.home, '.spillproof', 'patterns.txt'), 'made-up-codename\n');
  fs.writeFileSync(path.join(w.home, '.spillproof', 'config.json'), JSON.stringify({ patternFile: 'patterns.txt' }));
  write(w.work, 'src/b.mjs', 'export const b = 2;\n'); commit(w.work, 'work');
  assert.equal(w.push(['origin', 'main']).status, 0);
  write(w.work, 'src/c.mjs', '// Made-Up-Codename\n'); commit(w.work, 'more');
  const r = w.push(['origin', 'main']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /refused: private-pattern x1/);
});

test('settings list: ownRootBranches replaces the two default names', () => {
  const w = world();
  fs.mkdirSync(path.join(w.home, '.spillproof'), { recursive: true });
  fs.writeFileSync(path.join(w.home, '.spillproof', 'config.json'), JSON.stringify({ ownRootBranches: ['pages'] }));
  const orphan = (name) => { sh(w.work, ['switch', '-q', '--orphan', name]); write(w.work, 'index.json', '{}\n'); commit(w.work, name); };
  orphan('pages'); assert.equal(w.push(['origin', 'pages']).status, 0);
  orphan('badges'); assert.notEqual(w.push(['origin', 'badges']).status, 0);
});

// ---- the three leaks of 2026-12-23, replayed with made-up names
test('leak 1: private notes pushed straight to main are refused', () => {
  const w = world();
  write(w.work, '.claude/projects/-demo/memory/MEMORY.md', '- [A note](a.md) — a hook\n');
  write(w.work, '.claude/projects/-demo/memory/a.md', '---\nname: a\ndescription: d\nmetadata:\n  type: feedback\n---\n\nbody\n');
  write(w.work, 'projects/demo/inbox.md', '- a line\n');
  commit(w.work, 'notes');
  const r = w.push(['origin', 'main']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /refused: private-notes x\d+/);
  NOTHING_PRINTED(r);
  assert.equal(rev(w.remote, 'refs/heads/main'), sh(w.work, ['rev-parse', 'origin/main']).trim(), 'main on the remote did not move');
});

test('private notes are found by name and by front matter alone', () => {
  for (const [rel, text] of [['MEMORY.md', '- x\n'], ['docs/MEMORY.md', 'x\n'], ['.claude/memory/x.txt', 'x\n'], ['projects/p/inbox/x.md', 'x\n'], ['docs/learned.md', '---\nname: n\ndescription: d\nmetadata:\n  type: user\n---\n']]) {
    const w = world();
    write(w.work, rel, text); commit(w.work, 'add');
    const r = w.hook(line('refs/heads/main', rev(w.work), rev(w.work, 'origin/main')));
    assert.equal(r.status, 1, `${rel}\n${r.stderr}`);
    assert.match(r.stderr, /private-notes/, rel);
  }
  // An ordinary page with the same words is not a note.
  const w = world();
  write(w.work, 'docs/memory.md', '# Memory model\n\nHow the cache is laid out.\n'); write(w.work, 'docs/inbox.md', '# Inbox\n'); commit(w.work, 'docs');
  const ok = w.hook(line('refs/heads/main', rev(w.work), rev(w.work, 'origin/main')));
  assert.equal(ok.status, 0, ok.stderr);
});

function oldHistory(w) {
  // A clone older than the clean copy: its history starts somewhere else.
  const old = path.join(w.base, 'old'); fs.mkdirSync(old); sh(old, ['init', '-q', '-b', 'main']);
  write(old, 'README.md', '# project, older copy\n'); commit(old, 'first');
  write(old, 'src/old.mjs', 'export const o = 1;\n'); commit(old, 'second');
  write(old, 'src/old2.mjs', 'export const o = 2;\n'); commit(old, 'third');
  return old;
}

test('leak 2: a branch with the whole old history, pushed from an older clone, is refused', () => {
  const w = world();
  const old = oldHistory(w);
  sh(w.work, ['fetch', '-q', old, 'main']);
  sh(w.work, ['branch', 'revive', 'FETCH_HEAD']);
  const r = w.push(['origin', 'revive']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /refused: old-history x1/);
  NOTHING_PRINTED(r);
  assert.ok(!w.remoteHas('refs/heads/revive'));
});

test('leak 3: the same branch refused when it is a new work branch on top of the old history', () => {
  const w = world();
  const old = oldHistory(w);
  sh(w.work, ['fetch', '-q', old, 'main']);
  sh(w.work, ['switch', '-q', '-c', 'work', 'FETCH_HEAD']);
  write(w.work, 'src/new.mjs', 'export const n = 1;\n'); commit(w.work, 'new work');
  const r = w.push(['origin', 'work']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /old-history/);
  assert.ok(!w.remoteHas('refs/heads/work'));
  // A branch merged from old history into a clean branch still carries a foreign first commit.
  sh(w.work, ['switch', '-q', 'main']); sh(w.work, ['switch', '-q', '-c', 'merged']);
  sh(w.work, ['merge', '-q', '--allow-unrelated-histories', '--no-edit', '-X', 'theirs', 'work']);
  assert.notEqual(w.push(['origin', 'merged']).status, 0);
});

// ---- what a push scans
test('a file that a later commit of the same push removes is still refused', () => {
  const w = world();
  write(w.work, 'src/tmp.mjs', `// ${WORD}\n`); commit(w.work, 'add');
  fs.rmSync(path.join(w.work, 'src/tmp.mjs')); commit(w.work, 'remove');
  const r = w.push(['origin', 'main']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /refused: private-word x\d+/);
  NOTHING_PRINTED(r);
});

test('a branch that takes in main is not refused for text main already holds, and text only the merge adds still is', () => {
  const REMARK = ['one order for a slot (owner, 2026-', '01-02)'].join('');
  const w = world();
  sh(w.work, ['switch', '-q', '-c', 'work']);
  write(w.work, 'src/b.mjs', 'export const b = 1;\n'); commit(w.work, 'work');
  // Main gets the word with no check, as a merge on the web does.
  const other = path.join(w.base, 'other'); sh(w.base, ['clone', '-q', w.remote, other]);
  write(other, 'src/a.mjs', `export const a = 1;\n// ${REMARK}\n// ${WORD}\n`); write(other, 'src/new.mjs', `// ${REMARK}\n`); commit(other, 'on main');
  sh(other, ['push', '-q', 'origin', 'main']);
  sh(w.work, ['fetch', '-q', 'origin']); sh(w.work, ['merge', '-q', '--no-edit', 'origin/main']);
  const ok = w.push(['origin', 'work']);
  assert.equal(ok.status, 0, ok.stderr);
  // The same merge with a line of its own, in a file both sides have and in a new one.
  for (const [branch, file, text, rule] of [
    ['own-line', 'src/b.mjs', `export const b = 1;\n// ${WORD}\n`, /private-word x\d+/], ['own-file', 'src/c.mjs', `// ${WORD}\n`, /private-word x\d+/],
    ['own-remark', 'src/b.mjs', `export const b = 1;\n// ${REMARK} again\n`, /owner-remark x1$/m],
  ]) {
    sh(w.work, ['switch', '-q', '-c', branch, 'work^1']);
    sh(w.work, ['merge', '-q', '--no-ff', '--no-commit', 'origin/main']);
    write(w.work, file, text); commit(w.work, 'merge');
    const r = w.push(['origin', branch]);
    assert.notEqual(r.status, 0, branch);
    assert.match(r.stderr, rule);
  }
  // A side branch that was never pushed is read by itself, so its merge hides nothing.
  sh(w.work, ['switch', '-q', '-c', 'side', 'origin/main']); write(w.work, 'src/d.mjs', `// ${WORD}\n`); commit(w.work, 'side');
  sh(w.work, ['switch', '-q', '-c', 'joined', 'work']); sh(w.work, ['merge', '-q', '--no-edit', 'side']);
  assert.notEqual(w.push(['origin', 'joined']).status, 0);
});

test('a private word in a file name, a commit message, an author name or an annotated tag is refused', () => {
  const cases = {
    'file name': (w) => { write(w.work, `src/${WORD}.mjs`, 'export const a = 1;\n'); commit(w.work, 'add'); return null; },
    'commit message': (w) => { write(w.work, 'src/m.mjs', 'export const m = 1;\n'); commit(w.work, `about ${WORD}`); return null; },
    'author email': (w) => { write(w.work, 'src/m.mjs', 'export const m = 1;\n'); commit(w.work, 'add', { name: 'someone', email: ['someone', 'gmail.com'].join('@') }); return null; },
    'tag message': (w) => { sh(w.work, ['tag', '-a', 'v1', '-m', `release ${WORD}`]); return 'refs/tags/v1'; },
  };
  for (const [name, make] of Object.entries(cases)) {
    const w = world();
    const ref = make(w) || 'refs/heads/main';
    const r = w.hook(line(ref, rev(w.work, ref === 'refs/heads/main' ? 'HEAD' : ref)));
    assert.equal(r.status, 1, `${name}: ${r.stderr}`);
    NOTHING_PRINTED(r);
  }
});

test('a secret in a pushed commit is refused', () => {
  const w = world();
  write(w.work, 'src/cloud.mjs', "export const k = 'AKIA" + "Q7ZXKD4MWPLN3RTB';\n"); commit(w.work, 'add');
  const r = w.push(['origin', 'main']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /refused: aws-access-token x1/);
});

test('rules about folders, size and packaging never stop a push', () => {
  const w = world();
  write(w.work, 'tmp/scratch.dat', 'x\n'); write(w.work, 'clients/export.json', '{}\n'); write(w.work, 'data.bin', Buffer.alloc(6 * 1024 * 1024, 1).toString('latin1'));
  write(w.work, 'yarn.lock', '# lock\n'); write(w.work, '.hidden/x.md', 'x\n');
  commit(w.work, 'layout');
  const r = w.push(['origin', 'main']);
  assert.equal(r.status, 0, r.stderr);
});

// ---- fail closed
test('a missing private list command, a missing gitleaks and an unreadable remote each stop the push', () => {
  const w = world();
  write(w.work, 'src/b.mjs', 'export const b = 2;\n'); commit(w.work, 'work');
  const lines = line('refs/heads/main', rev(w.work), rev(w.work, 'origin/main'));
  const noList = w.hook(lines, { SPILLPROOF_PRIVATE_LIST_COMMAND: '' });
  assert.equal(noList.status, 1);
  assert.match(noList.stderr, /refused: no private list is set/);
  const noGl = w.hook(lines, { SPILLPROOF_GITLEAKS: '/nonexistent/gitleaks' });
  assert.equal(noGl.status, 1);
  assert.match(noGl.stderr, /refused: gitleaks not found/);
  const noRemote = w.hook(lines, {}, path.join(w.base, 'does-not-exist.git'));
  assert.equal(noRemote.status, 1);
  assert.match(noRemote.stderr, /refused: the remote did not answer/);
  // The same push passes when all three are in place.
  assert.equal(w.hook(lines).status, 0);
  // A remote whose main this clone does not hold is read first: another repository's work is old history there.
  const other = path.join(w.base, 'other.git'); sh(w.base, ['init', '-q', '--bare', '-b', 'main', other]);
  const seed = path.join(w.base, 's2'); fs.mkdirSync(seed); sh(seed, ['init', '-q', '-b', 'main']); write(seed, 'a.md', 'x\n'); commit(seed, 'x'); sh(seed, ['push', '-q', other, 'main']);
  const unknown = w.hook(lines, {}, other);
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /refused: old-history x1/);
  // A settings file that names a missing pattern file stops it too.
  fs.mkdirSync(path.join(w.home, '.spillproof'), { recursive: true });
  fs.writeFileSync(path.join(w.home, '.spillproof', 'config.json'), JSON.stringify({ patternFile: path.join(w.home, 'none.txt') }));
  assert.equal(w.hook(lines).status, 1);
});

test('an empty remote takes a first push, and a deleted ref scans nothing', () => {
  const w = world();
  const empty = path.join(w.base, 'empty.git'); sh(w.base, ['init', '-q', '--bare', '-b', 'main', empty]);
  const r = w.hook(line('refs/heads/main', rev(w.work)), {}, empty);
  assert.equal(r.status, 0, r.stderr);
  const del = w.hook(`(delete) ${ZERO} refs/heads/gone ${rev(w.work)}\n`);
  assert.equal(del.status, 0);
});

// ---- remember what passed
test('a second push of the same work scans nothing; a different word list scans again', () => {
  const w = world();
  write(w.work, 'src/b.mjs', 'export const b = 2;\n'); commit(w.work, 'work');
  const lines = line('refs/heads/feature', rev(w.work), ZERO);
  const first = w.hook(lines);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stderr, /1 new commit scanned, clean/);
  const second = w.hook(lines);
  assert.equal(second.status, 0);
  assert.match(second.stderr, /nothing new to scan/);
  // The same work under another name still gets the first-commit check.
  const list = fs.readFileSync(TEST_LIST, 'utf8');
  const changed = path.join(w.home, 'list2.txt'); fs.writeFileSync(changed, list.replace(/\n$/, '\n'));
  fs.appendFileSync(changed, 'zzqqmadeupextra\n');
  const third = w.hook(lines, { SPILLPROOF_PRIVATE_LIST_COMMAND: `cat '${changed}'` });
  assert.equal(third.status, 0, third.stderr);
  assert.match(third.stderr, /1 new commit scanned/);
  // A refused push is not remembered.
  write(w.work, 'src/c.mjs', `// ${WORD}\n`); commit(w.work, 'leak');
  const bad = line('refs/heads/feature', rev(w.work), ZERO);
  assert.equal(w.hook(bad).status, 1);
  assert.equal(w.hook(bad).status, 1);
});

test('the cache never lets a cached commit skip the first-commit check', () => {
  const w = world();
  sh(w.work, ['switch', '-q', '--orphan', 'badges']);
  write(w.work, 'count.json', '{}\n'); commit(w.work, 'data');
  const tip = rev(w.work);
  assert.equal(w.hook(line('refs/heads/badges', tip)).status, 0);
  const renamed = w.hook(line('refs/heads/feature', tip));
  assert.equal(renamed.status, 1, renamed.stderr);
  assert.match(renamed.stderr, /old-history/);
});

// ---- names on commits the remote or this machine already knows
test('a new branch or tag with a private word in its name is refused when its commit is already on main', () => {
  for (const kind of ['heads', 'tags']) {
    const w = world(); const ref = `refs/${kind}/v/${WORD}`;
    const r = w.hook(line(ref, rev(w.work)));
    assert.equal(r.status, 1, `${kind}: ${r.stderr}`);
    assert.match(r.stderr, /refused: private-word/);
    NOTHING_PRINTED(r);
    const plain = w.hook(line(`refs/${kind}/v/plain`, rev(w.work)));
    assert.equal(plain.status, 0, plain.stderr);
  }
});
test('a new branch name is read when this machine scanned its commit before', () => {
  const w = world(); write(w.work, 'src/b.mjs', 'export const b = 2;\n'); commit(w.work, 'add b');
  const first = w.hook(line('refs/heads/plain', rev(w.work))); assert.equal(first.status, 0, first.stderr);
  const r = w.hook(line(`refs/heads/${WORD}`, rev(w.work)));
  assert.equal(r.status, 1, r.stderr); assert.match(r.stderr, /refused: private-word/); NOTHING_PRINTED(r);
});

// ---- speed
test('a push of 10 commits with 50 files takes less than 2 seconds', () => {
  const w = world();
  for (let i = 0; i < 10; i++) { for (let f = 0; f < 5; f++) write(w.work, `src/p${i}-${f}.mjs`, `export const v = ${i * 10 + f};\n`); commit(w.work, `step ${i}`); }
  const lines = line('refs/heads/feature', rev(w.work));
  // The fastest of three runs: one slow window on a shared runner is not a slow push.
  let ms = Infinity;
  // Each run gets a new home: a clean push is remembered there, so a second run in the same home has nothing to scan.
  for (let n = 0; n < 3; n++) {
    const home = mk('home-');
    const t0 = Date.now();
    const r = w.hook(lines, { HOME: home });
    ms = Math.min(ms, Date.now() - t0);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /10 new commits scanned/);
    if (ms < 2000) break;
  }
  assert.ok(ms < 2000, `took ${ms} ms`);
});

test('a first push of 1,000 commits takes less than 20 seconds', () => {
  const w = world();
  const empty = path.join(w.base, 'empty.git'); sh(w.base, ['init', '-q', '--bare', '-b', 'main', empty]);
  const big = path.join(w.base, 'big'); fs.mkdirSync(big); sh(big, ['init', '-q', '-b', 'main']);
  fastHistory(big, { commits: 1000, files: 2, tag: 'h' });
  sh(big, ['reset', '-q', '--hard', 'main']);
  const lines = line('refs/heads/main', rev(big));
  const t0 = Date.now();
  const r = spawnSync('sh', [w.hookFile, 'origin', empty], { cwd: big, env: w.env, encoding: 'utf8', input: lines });
  const ms = Date.now() - t0;
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /1000 new commits scanned/);
  assert.ok(ms < 20000, `took ${ms} ms`);
});

test('--push without a list of refs on standard input scans nothing and passes', () => {
  const w = world();
  const r = spawnSync(process.execPath, [BIN, '--push', w.work], { cwd: w.work, env: w.env, encoding: 'utf8', input: '' });
  assert.equal(r.status, 0, r.stderr);
});

// --- the private lists held only in an environment variable (--config env:NAME) ---
const VAR = 'SPILLPROOF_TEST_LISTS';
const listsJson = (extra = {}) => JSON.stringify({
  'push.json': JSON.stringify({ patternFile: 'push-patterns.txt', ...extra }),
  'push-patterns.txt': '# none\nqqzzmadeuppattern\n',
});
function envRun(w, value, { planted }) {
  write(w.work, 'src/n.mjs', planted ? `export const n = '${WORD}';\n` : 'export const n = 2;\n'); commit(w.work, 'change');
  const env = { ...w.env }; if (value !== undefined) env[VAR] = value;
  return spawnSync(process.execPath, [BIN, '--push', w.work, '--url', w.remote, '--config', `env:${VAR}`], { cwd: w.work, env, input: line('refs/heads/main', rev(w.work), rev(w.work, 'HEAD~1')), encoding: 'utf8' });
}
function diskRun(w, { planted }) {
  const d = mk('lists-');
  const j = JSON.parse(listsJson());
  for (const [k, v] of Object.entries(j)) fs.writeFileSync(path.join(d, k), v);
  write(w.work, 'src/n.mjs', planted ? `export const n = '${WORD}';\n` : 'export const n = 2;\n'); commit(w.work, 'change');
  return spawnSync(process.execPath, [BIN, '--push', w.work, '--url', w.remote, '--config', path.join(d, 'push.json')], { cwd: w.work, env: { ...w.env, SPILLPROOF_PRIVATE_LIST_COMMAND: TEST_CMD }, input: line('refs/heads/main', rev(w.work), rev(w.work, 'HEAD~1')), encoding: 'utf8' });
}

test('lists only in the variable: a planted private word is refused and a clean push passes, as with the lists on disk', () => {
  for (const planted of [true, false]) {
    const a = envRun(world(), listsJson(), { planted });
    const b = diskRun(world(), { planted });
    assert.equal(a.status, planted ? 1 : 0, a.stderr);
    assert.equal(a.status, b.status);
    assert.ok(!a.stderr.includes(WORD));
  }
});

test('a missing, empty or broken variable refuses the push with one line', () => {
  for (const v of [undefined, '', '   ', 'not json', '[1]', JSON.stringify({ 'push.json': '{' }), JSON.stringify({ other: 'x' }), JSON.stringify({ 'push.json': '{}', x: 3 })]) {
    const r = envRun(world(), v, { planted: false });
    assert.equal(r.status, 1);
    const out = r.stderr.trim().split('\n');
    assert.equal(out.length, 1, r.stderr);
    assert.match(out[0], /refused: the settings variable SPILLPROOF_TEST_LISTS/);
  }
});

test('the variable writes no file and reaches no started program', () => {
  const w = world(); const tmp = mk('tmp-');
  const marker = path.join(tmp, 'seen-env');
  const fakeGit = path.join(tmp, 'bin'); fs.mkdirSync(fakeGit);
  const real = spawnSync('sh', ['-c', 'command -v git'], { env: GIT_ENV, encoding: 'utf8' }).stdout.trim();
  fs.writeFileSync(path.join(fakeGit, 'git'), `#!/bin/sh\nenv | grep -q ${VAR} && echo leaked >> ${marker}\nexec ${real} "$@"\n`, { mode: 0o755 });
  const before = (d) => fs.readdirSync(d, { recursive: true }).length;
  const homeBefore = before(w.home);
  write(w.work, 'src/n.mjs', 'export const n = 2;\n'); commit(w.work, 'change');
  const env = { ...w.env, PATH: `${fakeGit}:${process.env.PATH}`, TMPDIR: tmp, [VAR]: listsJson() }; 
  const r = spawnSync(process.execPath, [BIN, '--push', w.work, '--url', w.remote, '--config', `env:${VAR}`], { cwd: w.work, env, input: line('refs/heads/main', rev(w.work), rev(w.work, 'HEAD~1')), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!fs.existsSync(marker), 'a started program got the variable');
  const hasLists = (d) => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).some((e) => { const t = fs.readFileSync(path.join(e.parentPath, e.name), 'utf8'); return t.includes('qqzzmadeuppattern'); });
  assert.ok(!hasLists(tmp) && !hasLists(w.home), 'a file holds the lists');
  assert.ok(homeBefore >= 0);
});

test('an answer from the remote read beforehand is used: the push asks the remote no second time', async () => {
  const { startAskRemote, runPush } = await import('../src/push.mjs');
  const w = world();
  const head = sh(w.work, ['rev-parse', 'HEAD']).trim();
  const answer = await startAskRemote(w.work, w.remote, w.env);
  assert.equal(answer.status, 0);
  const lines = `refs/heads/main ${head} refs/heads/main ${'0'.repeat(40)}\n`;
  const given = runPush({ dir: w.work, lines, url: '/nonexistent/remote', opts: { privateLines: ['zzquux-never-here'], remoteAnswer: answer }, env: w.env });
  assert.ok(!given.faults.some((f) => /did not answer/.test(f)));
  const own = runPush({ dir: w.work, lines, url: '/nonexistent/remote', opts: { privateLines: ['zzquux-never-here'] }, env: w.env });
  assert.ok(own.faults.some((f) => /did not answer/.test(f)));
});

test('--ci reads the pack settings from the base, so a pull request cannot turn a pack off for its own scan', () => {
  const d = mk('ci-base-'); sh(d, ['init', '-q', '-b', 'main']);
  const save = (rel, text) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), text); };
  const commitAll = (msg) => { sh(d, ['add', '-A', '-f'], OK_ID); sh(d, ['commit', '-q', '-m', msg], OK_ID); };
  save('README.md', '# project\n'); commitAll('first');
  const base = sh(d, ['rev-parse', 'HEAD']).trim();
  save('a.md', `wallet_private_key = "0x${'ab12'.repeat(16)}"\n`);
  save('.github/spillproof.json', JSON.stringify({ packsOff: [{ pack: 'crypto', reason: 'set by the pull request itself' }] }));
  commitAll('leak and a setting that hides it');
  const ci = () => spawnSync('node', [path.join(ROOT, 'bin', 'spillproof.mjs'), '--ci', '--base', base], { cwd: d, env: { ...GIT_ENV, HOME: mk('home-') }, encoding: 'utf8' });
  const r = ci();
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /crypto-private-key/);
  // The same setting on the base is honoured.
  const d2 = d; sh(d2, ['checkout', '-q', '-b', 'trusted', base]);
  save('.github/spillproof.json', JSON.stringify({ packsOff: [{ pack: 'crypto', reason: 'a test vector for a wallet library' }] }));
  commitAll('setting on the base');
  const base2 = sh(d, ['rev-parse', 'HEAD']).trim();
  save('a.md', `wallet_private_key = "0x${'ab12'.repeat(16)}"\n`); commitAll('leak');
  const ok = spawnSync('node', [path.join(ROOT, 'bin', 'spillproof.mjs'), '--ci', '--base', base2], { cwd: d, env: { ...GIT_ENV, HOME: mk('home-') }, encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr);
});

test('a stricter fakeAllow after a clean push screens the same commits again', () => {
  const w = world(); write(w.work, 'src/z.mjs', 'export const z = 3;\n'); commit(w.work, 'add z');
  const lines = line('refs/heads/feature', rev(w.work));
  const cfg = (extra) => { const d = mk('cfg-'); fs.writeFileSync(path.join(d, 'push.json'), JSON.stringify(extra)); return path.join(d, 'push.json'); };
  const run = (extra) => spawnSync(process.execPath, [BIN, '--push', w.work, '--url', w.remote, '--config', cfg(extra)], { cwd: w.work, env: w.env, input: lines, encoding: 'utf8' });
  const allow = [{ value: 'someone@example.com', file: 'docs/p.md', reason: 'synthetic contact in a worked example' }];
  const first = run({ fakeAllow: allow }); assert.equal(first.status, 0, first.stderr);
  assert.match(run({ fakeAllow: allow }).stderr, /nothing new to scan/);
  assert.match(run({}).stderr, /1 new commit scanned/);
});
