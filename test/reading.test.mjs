// The optional reading step. Every text here is invented; the reader is a small stub program.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { kindOf, commitItems, parseReply, readItems, approveRead, showRead, itemKey, repoName } from '../src/reading.mjs';
import { settingsFault } from '../src/settings.mjs';
import { evaluate, SAMPLES } from '../tools/eval-reader.mjs';
import { mk, sh, GIT_ENV, TEST_LIST, OK_ID } from './helpers.mjs';
import { PRIVATE_WORD } from './plants.mjs';

const BIN = path.join(ROOT, 'bin', 'spillproof.mjs');
const DOUBT = 'the neighbour confided a quiet worry about her tenancy';

// A reader that holds any text with the word "worry" and logs one line (the length of the text) for each call.
function stubReader(dir, { sleep = 0 } = {}) {
  const f = path.join(dir, `reader-${sleep}.mjs`);
  fs.writeFileSync(f, `import fs from 'node:fs';
let s = ''; process.stdin.on('data', (c) => { s += c; });
process.stdin.on('end', () => {
  const { text } = JSON.parse(s);
  if (process.env.READER_LOG) fs.appendFileSync(process.env.READER_LOG, text.length + '\\n');
  const go = () => console.log(JSON.stringify(/worry/.test(text) ? { verdict: 'hold', reason: 'private story' } : { verdict: 'pass', reason: 'ok' }));
  ${sleep} ? setTimeout(go, ${sleep}) : go();
});
`);
  return [process.execPath, f];
}
const calls = (log) => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).length : 0);
const envWith = (home, log) => ({ SPILLPROOF_HOME: home, HOME: home, READER_LOG: log, PATH: process.env.PATH });

test('only prose, comments, commit messages, fixtures and test data are read; code, lock files and generated files are not', () => {
  assert.equal(kindOf('README.md'), 'prose');
  assert.equal(kindOf('docs/guide.txt'), 'prose');
  assert.equal(kindOf('test/fixtures/people.json'), 'test-data');
  assert.equal(kindOf('tests/data/mail.csv'), 'test-data');
  assert.equal(kindOf('src/app.mjs'), 'comment');
  for (const f of ['package-lock.json', 'yarn.lock', 'sub/Cargo.lock', 'dist/app.js', 'public/app.min.js', 'logo.png', 'config.json', 'src/data.bin']) assert.equal(kindOf(f), null, f);
  const items = commitItems({ message: 'Add the parser for list input', added: [
    { file: 'src/app.mjs', lines: ['const x = 1;', '// a comment about the parser, plain enough', 'return x;'] },
    { file: 'package-lock.json', lines: ['"resolved": "something long enough to read"'] },
    { file: 'README.md', lines: ['A plain sentence about the tool.'] },
  ] });
  assert.deepEqual(items.map((i) => i.kind), ['commit-message', 'comment', 'prose']);
  assert.ok(!items[1].text.includes('const x'));
});

test('a line a rule refuses never reaches the reader', () => {
  const items = commitItems({ message: 'fine message here', added: [{ file: 'a.md', lines: ['harmless first line here', `${PRIVATE_WORD} is here`, 'harmless last line here'] }], clean: (l) => !l.includes(PRIVATE_WORD.slice(0, 7)) });
  assert.ok(items.every((i) => !i.text.includes(PRIVATE_WORD.slice(0, 7))));
  assert.ok(items.some((i) => i.text.includes('harmless last')));
});

test('a reply is read as JSON or as a first word; anything else is no answer', () => {
  assert.deepEqual(parseReply('{"verdict":"hold","reason":"story"}\n'), { verdict: 'hold', reason: 'story' });
  assert.deepEqual(parseReply('thinking\npass: nothing private'), { verdict: 'pass', reason: 'nothing private' });
  assert.equal(parseReply('maybe'), null);
  assert.equal(parseReply(''), null);
  assert.equal(parseReply('{"verdict":"yes"}'), null);
});

test('a doubtful text is held, a yes lets exactly that text pass, and a text already read is not read again', () => {
  const tmp = mk('read-'); const home = path.join(tmp, 'h'); const log = path.join(tmp, 'log');
  const command = stubReader(tmp); const env = envWith(home, log);
  const doubt = { kind: 'prose', text: DOUBT }; const fine = { kind: 'prose', text: 'a plain note about the build steps' };
  let r = readItems([doubt, fine], { command, env });
  assert.equal(r.held.length, 1); assert.equal(r.held[0].kind, 'prose'); assert.equal(r.read, 2);
  assert.equal(calls(log), 2);
  // The held text can be read on this machine only through its id.
  const id = r.held[0].id;
  assert.match(showRead(id, env).message, /private story/);
  assert.ok(showRead(id, env).message.includes(DOUBT));
  assert.equal(showRead('deadbeefdead', env).ok, false);
  assert.equal(approveRead(id, env).ok, true);
  r = readItems([doubt, fine], { command, env });
  assert.deepEqual(r.held, []);
  assert.equal(calls(log), 2, 'no second read');
  // A text that differs by one word is a new text.
  r = readItems([{ kind: 'prose', text: `${DOUBT}, again` }], { command, env });
  assert.equal(r.held.length, 1);
  assert.notEqual(itemKey(command, doubt), itemKey(command, { kind: 'prose', text: `${DOUBT}.` }));
});

test('a text whose answer is kept waits less than 5 seconds even when the reader is slow', () => {
  const tmp = mk('read-'); const home = path.join(tmp, 'h'); const log = path.join(tmp, 'log');
  const env = envWith(home, log);
  const fast = stubReader(tmp); const items = [{ kind: 'prose', text: 'a plain note about the build steps' }];
  readItems(items, { command: fast, env });
  const t = Date.now();
  const r = readItems(items, { command: fast, env, deadline: Date.now() + 60000 });
  assert.ok(Date.now() - t < 5000);
  assert.deepEqual(r.held, []); assert.equal(calls(log), 1);
});

test('a text with no answer by the deadline is held, and is read again at the next try', () => {
  const tmp = mk('read-'); const home = path.join(tmp, 'h'); const log = path.join(tmp, 'log');
  const env = envWith(home, log);
  const items = [{ kind: 'prose', text: 'a plain note about the build steps' }];
  const slow = stubReader(tmp, { sleep: 2000 });
  let r = readItems(items, { command: slow, env, deadline: Date.now() + 1500 });
  assert.equal(r.held.length, 1);
  const broken = [process.execPath, '-e', 'process.exit(3)'];
  r = readItems(items, { command: broken, env });
  assert.equal(r.held.length, 1);
  r = readItems(items, { command: slow, env, deadline: Date.now() + 60000 });
  assert.deepEqual(r.held, [], 'with time to answer, the same text is read and passes');
});

test('the settings accept a reader and a question command as lists, and refuse other shapes', () => {
  assert.equal(settingsFault({ readCommand: ['node', 'r.mjs'], askCommand: ['node', 'a.mjs'] }, 'settings'), null);
  assert.match(settingsFault({ readCommand: 'node r.mjs' }, 'settings'), /readCommand must be a list/);
});

test('the repository name for the question comes from the remote address or the folder', () => {
  assert.equal(repoName('https://example.com/org/some-repo.git', '/x/y'), 'some-repo');
  assert.equal(repoName('', '/x/work-dir'), 'work-dir');
});

test('the sample set holds at least 40 invented samples, half private; the measure counts misses and false alarms', () => {
  const samples = JSON.parse(fs.readFileSync(SAMPLES, 'utf8'));
  assert.ok(samples.length >= 40);
  assert.equal(samples.filter((s) => s.private).length, samples.length / 2);
  assert.equal(new Set(samples.map((s) => s.id)).size, samples.length);
  // A weak reader that holds only texts that say "client": it misses private samples that do not, and holds harmless ones that do.
  const tmp = mk('eval-'); const f = path.join(tmp, 'weak.mjs');
  fs.writeFileSync(f, `let s='';process.stdin.on('data',c=>s+=c);process.stdin.on('end',()=>{const {text}=JSON.parse(s);console.log(JSON.stringify({verdict:/client/i.test(text)?'hold':'pass',reason:'x'}));});`);
  const r = evaluate([process.execPath, f], samples);
  const held = (s) => /client/i.test(s.text);
  assert.deepEqual(r.misses, samples.filter((s) => s.private && !held(s)).map((s) => s.id));
  assert.deepEqual(r.falseAlarms, samples.filter((s) => !s.private && held(s)).map((s) => s.id));
  assert.ok(r.misses.length > 0 && r.misses.length < 20);
  const none = evaluate([process.execPath, '-e', 'process.exit(1)'], samples.slice(0, 4), 5000);
  assert.equal(none.noAnswer, 4); assert.equal(none.misses.length, 0);
});

// ---- the whole path: commit-time read, then the push ----
function world(extraCfg = {}) {
  const base = mk('readpush-');
  const remote = path.join(base, 'remote.git'); sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const seed = path.join(base, 'seed'); fs.mkdirSync(seed); sh(seed, ['init', '-q', '-b', 'main']);
  fs.writeFileSync(path.join(seed, 'README.md'), '# project\n'); sh(seed, ['add', '-A']); sh(seed, ['commit', '-q', '-m', 'first']);
  sh(seed, ['push', '-q', remote, 'main']);
  const work = path.join(base, 'work'); sh(base, ['clone', '-q', remote, work]);
  const stub = path.join(base, 'gitleaks'); fs.writeFileSync(stub, '#!/bin/sh\nwhile [ $# -gt 0 ]; do [ "$1" = --report-path ] && echo "[]" > "$2"; shift; done\n', { mode: 0o755 });
  const home = path.join(base, 'home'); const log = path.join(base, 'log');
  const command = stubReader(base);
  const cfg = path.join(base, 'config.json');
  fs.writeFileSync(cfg, JSON.stringify({ readCommand: command, ...extraCfg }));
  const env = { ...GIT_ENV, HOME: home, SPILLPROOF_HOME: home, SPILLPROOF_WORDLIST: TEST_LIST, SPILLPROOF_FINDINGS_DIR: path.join(base, 'find'), SPILLPROOF_GITLEAKS: stub, SPILLPROOF_NO_TOOL_FALLBACK: '1', READER_LOG: log };
  const commit = (rel, text, msg = 'add a note') => { fs.mkdirSync(path.dirname(path.join(work, rel)), { recursive: true }); fs.writeFileSync(path.join(work, rel), text); sh(work, ['add', '-A', '-f']); sh(work, ['commit', '-q', '-m', msg]); return sh(work, ['rev-parse', 'HEAD']).trim(); };
  const run = (args, input = '') => spawnSync(process.execPath, [BIN, ...args], { cwd: work, env, encoding: 'utf8', input });
  const push = (sha) => run(['--push', work, '--remote', 'origin', '--url', remote, '--config', cfg], `refs/heads/main ${sha} refs/heads/main ${sh(remote, ['rev-parse', 'main']).trim()}\n`);
  return { work, log, run, push, commit, cfg, env };
}

test('a push waits for the read, holds the doubtful text with one line, and a yes lets exactly that text pass', () => {
  const w = world();
  const sha = w.commit('docs/notes.md', `${DOUBT}\n`, 'Add the notes file');
  const held = w.push(sha);
  assert.equal(held.status, 1, held.stderr);
  const out = held.stdout + held.stderr;
  assert.match(out, /refused: read-hold x1/); assert.match(out, /held for your read: prose x1 \(id [0-9a-f]{12}\)/);
  for (const bad of [DOUBT, 'worry', 'notes.md', 'private story']) assert.ok(!out.includes(bad), `output names "${bad}"`);
  const id = /id ([0-9a-f]{12})/.exec(out)[1];
  const shown = w.run(['--show-read', id]);
  assert.equal(shown.status, 0); assert.ok(shown.stdout.includes(DOUBT) && shown.stdout.includes('private story'));
  assert.equal(w.run(['--approve-read', id]).status, 0);
  const again = w.push(sha);
  assert.equal(again.status, 0, again.stderr + again.stdout);
  // A different doubtful text is still held.
  const sha2 = w.commit('docs/more.md', `${DOUBT} and more\n`);
  assert.equal(w.push(sha2).status, 1);
});

test('the read starts at the commit: the answer is ready, and the push asks nothing and waits less than 5 seconds', () => {
  const w = world();
  const sha = w.commit('docs/plain.md', 'A plain sentence about how to run the tool.\n', 'Document how to run the tool');
  const r = w.run(['--read-commit', w.work, '--config', w.cfg]);
  assert.equal(r.status, 0); assert.equal(r.stdout + r.stderr, '');
  const n = calls(w.log); assert.ok(n >= 2, 'the message and the file were read');
  const t = Date.now();
  const p = w.push(sha);
  assert.ok(Date.now() - t < 5000, `push took ${Date.now() - t} ms`);
  assert.equal(p.status, 0, p.stderr + p.stdout);
  assert.equal(calls(w.log), n, 'nothing was read twice');
});

test('text a rule refuses never reaches the reader, and code and lock files are not read', () => {
  const w = world();
  const sha = w.commit('docs/a.md', `${PRIVATE_WORD} sits in this line\n`, 'Add a plain note file');
  const p = w.push(sha);
  assert.equal(p.status, 1); assert.match(p.stderr, /refused: private-word/);
  assert.equal(calls(w.log), 0, 'a push a rule refuses reads nothing');
  const w2 = world();
  const sha2 = w2.commit('src/code.mjs', 'export const worry = 1;\n', 'Add the constant');
  assert.equal(w2.push(sha2).status, 0);
  assert.equal(calls(w2.log), 1, 'code was not read');
});

test('a reader that cannot answer holds the push; the one question goes to the ask command with the repository and the kind only', () => {
  const w0 = world();
  const askLog = path.join(path.dirname(w0.cfg), 'ask.json'); const askProg = path.join(path.dirname(w0.cfg), 'ask.mjs');
  fs.writeFileSync(askProg, `import fs from 'node:fs'; let s=''; process.stdin.on('data',c=>s+=c); process.stdin.on('end',()=>fs.appendFileSync(${JSON.stringify(askLog)}, s+'\\n'));`);
  fs.writeFileSync(w0.cfg, JSON.stringify({ readCommand: [process.execPath, '-e', 'process.exit(4)'], askCommand: [process.execPath, askProg] }));
  const sha = w0.commit('docs/n.md', 'A plain sentence that no reader could answer.\n', 'Note');
  const p = w0.push(sha);
  assert.equal(p.status, 1);
  assert.match(p.stderr, /refused: read-hold/);
  const asked = fs.readFileSync(askLog, 'utf8').trim().split('\n');
  assert.equal(asked.length, 1);
  const q = JSON.parse(asked[0]);
  assert.deepEqual(Object.keys(q).sort(), ['count', 'kind', 'repository']);
  assert.equal(q.repository, 'remote'); assert.ok(!asked[0].includes('plain sentence'));
});
