// Wrong blocks found by replaying real pushes: each case is made up and has the shape of the real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runPush } from '../src/push.mjs';
import { ownerOf } from '../src/privaterules.mjs';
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
