// Wrong blocks found by replaying real pushes: each case is made up and has the shape of the real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runPush } from '../src/push.mjs';
import { ownerOf, githubRepo } from '../src/where.mjs';
import { githubSystem } from '../src/identity.mjs';
import { mk, sh, GIT_ENV, OK_ID } from './helpers.mjs';

const WORD = ['quillmoor', 'harbour'].join('');
const HANDLE = `${WORD}-dev`;
const listCmd = (lines) => { const f = path.join(mk('wb-'), 'list'); fs.writeFileSync(f, `${lines.join('\n')}\n`); return `cat ${f}`; };
const write = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
const add = (dir, msg, id = OK_ID, extra = {}) => { sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', '-m', msg], id, extra); };

function pushOf(files, { opts = {}, url, id = OK_ID, extra = {}, msg = 'add files' } = {}) {
  const base = mk('wb-r-');
  const remote = path.join(base, 'remote.git'); sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const work = path.join(base, 'work'); fs.mkdirSync(work); sh(work, ['init', '-q', '-b', 'main']);
  write(work, 'README.md', '# project\n'); add(work, 'first'); sh(work, ['push', '-q', remote, 'main']);
  for (const [f, t] of Object.entries(files)) write(work, f, t);
  add(work, msg, id, extra);
  const sha = sh(work, ['rev-parse', 'HEAD']).trim();
  const ref = 'refs/heads/work';
  return runPush({ dir: work, lines: `${ref} ${sha} ${ref} ${'0'.repeat(40)}\n`, remote: 'origin', url: url || remote, opts: { findingsDir: mk('find-'), allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email], privateListCommand: listCmd([WORD]), ...opts }, env: { ...GIT_ENV, PATH: process.env.PATH } });
}
const GH = 'github.com';
const rules = (res) => res.findings.map((f) => f.rule);

test('a list word found only inside the handle of the repository owner passes', () => {
  const res = pushOf({ '.github/workflows/ci.yml': `steps:\n  - uses: ${HANDLE}/setup@v1\n`, 'README.md': `# project\nSee https://github.com/${HANDLE}/tool\n` }, { opts: { owner: HANDLE } });
  assert.ok(!rules(res).includes('private-word'), rules(res).join());
});

test('the owner is read from the push address', () => {
  assert.equal(ownerOf('git@github.com:Some-Owner/repo.git'), 'Some-Owner');
  assert.equal(ownerOf('https://github.com/Some-Owner/repo'), 'Some-Owner');
  assert.equal(ownerOf('ssh://git@github.com/Some-Owner/repo.git'), 'Some-Owner');
  assert.equal(ownerOf('/tmp/remote.git'), null);
  // A host that only contains github.com is another host, in every address form.
  for (const u of ['https://github.com.example.net/Some-Owner/repo', `${['git', 'github.com.example.net'].join('@')}:Some-Owner/repo.git`, 'https://notgithub.com/Some-Owner/repo', `ssh://${['git', 'evil-github.com'].join('@')}/Some-Owner/repo`, 'https://example.net/github.com/Some-Owner/repo', `https://${['github.com', 'example.net'].join('@')}/Some-Owner/repo`]) assert.equal(ownerOf(u), null, u);
  assert.deepEqual(githubRepo('https://github.com/Some-Owner/repo.name.git/'), { owner: 'Some-Owner', name: 'repo.name' });
  const res = pushOf({ 'a.md': `uses: ${HANDLE}/setup@v1\n` }, { url: `git@github.com:${HANDLE}/repo.git` });
  assert.ok(!rules(res).includes('private-word'), rules(res).join());
});

test('the same word on its own, or in another name, is still refused for that owner', () => {
  for (const text of [`see ${WORD}\n`, `see ${WORD}-other/tool\n`, `see x${HANDLE}\n`, `${HANDLE} and ${WORD}\n`]) {
    const res = pushOf({ 'a.md': text }, { opts: { owner: HANDLE } });
    assert.ok(rules(res).includes('private-word'), text);
  }
});

test('the handle of another account is still refused', () => {
  assert.ok(rules(pushOf({ 'a.md': `uses: ${HANDLE}/setup@v1\n` }, { opts: { owner: 'someone-else' } })).includes('private-word'));
});

test('a bot author and the GitHub web committer pass an allowed identity list', () => {
  const bot = { name: 'tool-bot[bot]', email: '12345678+tool-bot[bot]@users.noreply.github.com' };
  const res = pushOf({ 'a.md': 'hello\n' }, { id: bot, extra: { GIT_COMMITTER_NAME: 'GitHub', GIT_COMMITTER_EMAIL: 'noreply@github.com' } });
  assert.ok(!rules(res).some((r) => r.startsWith('identity')), rules(res).join());
});

test('a person with a no-reply address is still checked against the allowed list', () => {
  assert.equal(githubSystem('12345+some-person@users.noreply.github.com'), false);
  assert.equal(githubSystem('someone@example.com'), false);
  const res = pushOf({ 'a.md': 'hello\n' }, { id: { name: 'Some Person', email: '12345+some-person@users.noreply.github.com' } });
  assert.ok(rules(res).includes('identity'));
});

test('the support address of GitHub in a Signed-off-by line of a commit message passes', () => {
  const msg = `Bump a tool\n\nSigned-off-by: dependabot[bot] <support@${GH}>`;
  const res = pushOf({ 'a.md': 'hello\n' }, { msg });
  assert.deepEqual(rules(res), [], rules(res).join());
});

test('an unknown address in the same message is still refused', () => {
  const msg = `Bump a tool\n\nSigned-off-by: dependabot[bot] <support@${GH}>\nSigned-off-by: Some One <some.one@${GH.replace('github.com', 'mailbox-demo.org')}>`;
  assert.ok(rules(pushOf({ 'a.md': 'hello\n' }, { msg })).length > 0);
});

// A branch deleted on the remote after its pull request merged, pushed again as a new branch, with one ordinary commit that holds all of main.
function wholeMainPush({ renameTo } = {}) {
  const base = mk('wb-m-');
  const remote = path.join(base, 'remote.git'); sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const work = path.join(base, 'work'); fs.mkdirSync(work); sh(work, ['init', '-q', '-b', 'main']);
  write(work, 'README.md', '# project\n'); add(work, 'first');
  sh(work, ['switch', '-q', '-c', 'old']);
  const lines = Array.from({ length: 40 }, (_, i) => `const host${i} = '10.20.30.${i + 1}';`).join('\n') + '\n';
  sh(work, ['switch', '-q', 'main']);
  write(work, 'src/net.mjs', lines); write(work, 'docs/notes.md', `see ${WORD}\n`); add(work, 'main grows');
  sh(work, ['push', '-q', remote, 'main']);
  // the branch: cut from the first commit, one ordinary commit adds the same files
  sh(work, ['switch', '-q', 'old']);
  write(work, renameTo || 'src/net.mjs', lines); write(work, 'docs/notes.md', `see ${WORD}\n`); add(work, 'bring main in');
  const sha = sh(work, ['rev-parse', 'HEAD']).trim(); const ref = 'refs/heads/old';
  return runPush({ dir: work, lines: `${ref} ${sha} ${ref} ${'0'.repeat(40)}\n`, remote: 'origin', url: remote, opts: { findingsDir: mk('find-'), allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email], privateListCommand: listCmd([WORD]) }, env: { ...GIT_ENV, PATH: process.env.PATH } });
}

test('one ordinary commit that brings all of main into a new branch adds nothing new', () => {
  const res = wholeMainPush();
  assert.deepEqual(rules(res), [], rules(res).join());
});

test('a file of main moved to another path in the branch adds no new lines', () => {
  const res = wholeMainPush({ renameTo: 'src/moved/net.mjs' });
  assert.deepEqual(rules(res), [], rules(res).join());
});

// A main where many files hold the same common lines, and a branch with one commit that adds those lines to new files.
// `change` edits the branch before its commit. Every git process of the scan is counted by a stand-in named git, first on PATH; `broken` makes
// the stand-in fail each ls-tree of the pushed commit. Each push has its own home folder: two tests in one second make the same commit, and a
// commit that passed before is not read again.
const NET = `const host = "10.20.30.${4}";\n`;
function commonLinesPush({ files = 20, added = 10, change = () => {}, broken = false } = {}) {
  const base = mk('wb-c-');
  const remote = path.join(base, 'remote.git'); sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const work = path.join(base, 'work'); fs.mkdirSync(work); sh(work, ['init', '-q', '-b', 'main']);
  const common = Array.from({ length: added }, (_, i) => `}${')'.repeat(i)};`).join('\n') + '\n';
  for (let i = 0; i < files; i++) write(work, `src/f${i}.mjs`, common);
  write(work, 'docs/net.md', NET); add(work, 'first');
  sh(work, ['push', '-q', remote, 'main']); sh(work, ['switch', '-q', '-c', 'side']);
  write(work, 'src/new.mjs', common); change(work); add(work, 'more');
  const sha = sh(work, ['rev-parse', 'HEAD']).trim(); const ref = 'refs/heads/side';
  const real = process.env.PATH.split(path.delimiter).map((d) => path.join(d, 'git')).find((f) => fs.existsSync(f));
  const bin = path.join(base, 'bin'); const log = path.join(base, 'calls'); fs.mkdirSync(bin); fs.writeFileSync(log, '');
  const fail = broken ? `case "$*" in *ls-tree*${sha}*) exit 128;; esac\n` : '';
  fs.writeFileSync(path.join(bin, 'git'), `#!/bin/sh\necho "$*" >> '${log}'\n${fail}exec '${real}' "$@"\n`, { mode: 0o755 });
  const PATH = `${bin}${path.delimiter}${process.env.PATH}`; const before = process.env.PATH; process.env.PATH = PATH;
  try {
    const res = runPush({ dir: work, lines: `${ref} ${sha} ${ref} ${'0'.repeat(40)}\n`, remote: 'origin', url: remote, opts: { findingsDir: mk('find-'), allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email], privateListCommand: listCmd([WORD]) }, env: { ...GIT_ENV, PATH, HOME: base } });
    assert.deepEqual(res.faults, []);
    return { res, calls: fs.readFileSync(log, 'utf8').split('\n').filter(Boolean) };
  } finally { process.env.PATH = before; }
}
// The line goes to a file with other text, so git reads it as an added line and not as a rename.
const moveNet = (to) => (w) => { fs.rmSync(path.join(w, 'docs/net.md')); write(w, to, `${NET}${Array.from({ length: 20 }, (_, i) => `other text ${i}`).join('\n')}\n`); };

test('a commit with many common lines starts a fixed number of git processes, not one for each main file that holds a line', () => {
  const few = commonLinesPush({ files: 5, added: 3 }); const many = commonLinesPush();
  assert.deepEqual(rules(many.res), []);
  assert.ok(few.calls.length > 5, 'the stand-in counts the git processes');
  assert.equal(many.calls.length, few.calls.length, `${few.calls.length} git processes for 3 lines in 5 files, ${many.calls.length} for 10 lines in 20 files`);
});

test('a line of a main file is public in another file only when the commit no longer has the main file', () => {
  assert.deepEqual(rules(commonLinesPush({ change: moveNet('docs/moved.md') }).res), [], 'moved');
  const copied = commonLinesPush({ change: (w) => write(w, 'docs/copy.md', NET) });
  assert.ok(rules(copied.res).length > 0, 'copied: the main file is still there');
  // The path of the main file is now a folder: the path is still in the commit.
  assert.ok(rules(commonLinesPush({ change: moveNet('docs/net.md/inner.md') }).res).length > 0, 'the path became a folder');
});

test('when the paths of the pushed commit cannot be read, a moved line is not taken as public', () => {
  assert.ok(rules(commonLinesPush({ change: moveNet('docs/moved.md'), broken: true }).res).length > 0);
});

// A dependency bot's commit message links to the public repository of the tool it bumps; that tool's owner may hold a word of the list.
test('a dependency update message may link a public repository of another account that holds a private word, and no other line may', () => {
  const bump = (...lines) => ['Bump the tool', '', ...lines].join('\n');
  const repo = `https://${GH}/${WORD}-sh/tool`;
  const good = bump(`Bumps the dev group with 1 update: [tool](${repo}).`, '', 'Updates `tool` from 1.0.0 to 1.0.1', `- [Release notes](${repo}/releases)`, `- [Changelog](${repo}/blob/main/CHANGELOG.md)`, `- [Commits](${repo}/compare/1.0.0...1.0.1)`);
  const run = (msg, list = [WORD]) => rules(pushOf({ 'a.txt': 'hello\n' }, { msg, opts: { privateListCommand: listCmd(list) } }));
  const bad = good.split('\n').slice(2).filter(Boolean).filter((l) => run(bump(l)).length).map((l) => l.replace(WORD, 'W'));
  assert.deepEqual(bad, []);
  assert.deepEqual(run(good), []);
  assert.ok(run(bump(`Bumps ${WORD} from 1 to 2`)).includes('private-word'), 'the word in plain text still fires');
  assert.ok(run(bump(`- [Release notes](${repo}/releases) ${WORD} said so`)).includes('private-word'), 'a link line with more on it still fires');
  assert.ok(run(bump(`- [${WORD}](${repo}/releases)`)).includes('private-word'), 'the word in the bullet link text still fires');
});
