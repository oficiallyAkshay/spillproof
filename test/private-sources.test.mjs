// The four places the private list can live: each one refuses the same made-up word, two together both count, a source out of
// reach or empty stops a push, and a list file inside the repository being pushed is refused. Words are put together while the test runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runPush } from '../src/push.mjs';
import { readConfigured } from '../src/privaterules.mjs';
import { parseSourceSpec, sourceInRepo } from '../src/privatesources.mjs';
import { settingsFault } from '../src/settings.mjs';
import { setup } from '../src/setup.mjs';
import { mk, sh, GIT_ENV, OK_ID } from './helpers.mjs';

const WORD = ['quillmoor', 'harbour'].join('');
const WORD2 = ['tamsin', 'brook', 'ledger'].join('');

// Fake gh and op programs on PATH: they answer from files of their own folder.
function fakeBin() {
  const bin = mk('bin-'); const data = mk('data-');
  fs.writeFileSync(path.join(bin, 'gh'), `#!/bin/sh
case "$*" in
  *"--jq .private"*) cat "${data}/visibility" 2>/dev/null || exit 1 ;;
  *contents*) cat "${data}/repofile" 2>/dev/null || exit 1 ;;
  *) exit 1 ;;
esac
`, { mode: 0o755 });
  fs.writeFileSync(path.join(bin, 'op'), `#!/bin/sh
cat "${data}/opfield" 2>/dev/null || exit 1
`, { mode: 0o755 });
  return { bin, data, put: (n, t) => fs.writeFileSync(path.join(data, n), t) };
}
const fb = fakeBin();
const ENV = { ...GIT_ENV, PATH: `${fb.bin}:${process.env.PATH}` };
const textFile = (t, name = 'list.txt') => { const f = path.join(mk('src-'), name); fs.writeFileSync(f, t); return f; };

const makers = {
  file: (words) => ({ type: 'file', path: textFile(`# c\n${words.join('\n')}\n`) }),
  envfile: (words) => ({ type: 'envfile', path: textFile(`OTHER=x\nexport PRIV_LIST="${words.join(',')}"\n`, '.env'), name: 'PRIV_LIST' }),
  repo: (words) => { fb.put('visibility', 'true'); fb.put('repofile', `${words.join('\n')}\n`); return { type: 'repo', repo: 'demo-owner/demo-lists', path: 'words.txt' }; },
  '1password': (words) => { fb.put('opfield', words.join('\n')); return { type: '1password', ref: 'op://demo-vault/demo-item/list' }; },
};

function repo(message = 'add a file') {
  const dir = mk('src-repo-');
  sh(dir, ['init', '-q', '-b', 'main']);
  fs.writeFileSync(path.join(dir, 'a.mjs'), `export const a = '${WORD}';\n`);
  sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', message]);
  return dir;
}
const push = (dir, sources) => {
  const sha = sh(dir, ['rev-parse', 'HEAD']).trim();
  return runPush({ dir, lines: `refs/heads/main ${sha} refs/heads/main ${'0'.repeat(40)}\n`, opts: { findingsDir: mk('find-'), allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email], privateSources: sources }, env: ENV });
};

for (const type of Object.keys(makers)) {
  test(`${type} source: the made-up word stops a push, and a clean file passes`, () => {
    const bad = push(repo(), [makers[type]([WORD])]);
    assert.equal(bad.pass, false);
    assert.ok(bad.findings.some((f) => f.rule === 'private-word'), JSON.stringify(bad));
    assert.ok(!JSON.stringify(bad).toLowerCase().includes(WORD));
    const clean = push(repo(), [makers[type]([WORD2])]);
    assert.equal(clean.pass, true, JSON.stringify(clean));
  });
}

test('two sources together: the word of each counts', () => {
  const sources = [makers.file([WORD2]), makers.envfile([WORD])];
  const r = readConfigured({ sources }, ENV);
  assert.equal(r.lines.length, 2);
  assert.equal(push(repo(), sources).pass, false);
  const dir = repo(); fs.writeFileSync(path.join(dir, 'b.mjs'), `// ${WORD2}\n`); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'second']);
  assert.ok(push(dir, [makers.file([WORD2]), makers.envfile(['unrelated'])]).findings.some((f) => f.rule === 'private-word'));
});

test('env file entries split by commas or lines', () => {
  const f = textFile(`LIST='one-a, one-b\none-c'\n`, '.env');
  assert.deepEqual(readConfigured({ sources: [{ type: 'envfile', path: f, name: 'LIST' }] }, ENV).lines, ['one-a', 'one-b', 'one-c']);
});

test('a source out of reach or empty stops a push with one line that names it and holds no entry', () => {
  const missing = { file: { type: 'file', path: '/nonexistent/list.txt' }, envfile: { type: 'envfile', path: '/nonexistent/.env', name: 'X' }, repo: null, '1password': null };
  fs.rmSync(path.join(fb.data, 'visibility'), { force: true }); fs.rmSync(path.join(fb.data, 'repofile'), { force: true }); fs.rmSync(path.join(fb.data, 'opfield'), { force: true });
  missing.repo = { type: 'repo', repo: 'demo-owner/demo-lists', path: 'words.txt' };
  missing['1password'] = { type: '1password', ref: 'op://demo-vault/demo-item/list' };
  for (const [type, s] of Object.entries(missing)) {
    const r = push(repo(), [s]);
    assert.equal(r.pass, false, type); assert.equal(r.faults.length, 1, type);
    assert.match(r.faults[0], /cannot be read/, type);
  }
  const empties = { file: { type: 'file', path: textFile('# only a comment\n') }, envfile: { type: 'envfile', path: textFile('X=\n', '.env'), name: 'X' }, repo: makers.repo([]), '1password': makers['1password']([]) };
  for (const [type, s] of Object.entries(empties)) {
    const r = push(repo(), [s]);
    assert.equal(r.pass, false, type); assert.equal(r.faults.length, 1, type);
    assert.match(r.faults[0], /is empty/, type);
  }
});

test('a public private-repository source is never read', () => {
  const s = makers.repo([WORD]); fb.put('visibility', 'false');
  assert.match(readConfigured({ sources: [s] }, ENV).fault, /cannot be read/);
});

test('a list file inside the repository being pushed is refused; one outside, or ignored, is not', () => {
  const dir = repo();
  fs.writeFileSync(path.join(dir, 'words.txt'), `${WORD2}\n`); sh(dir, ['add', '-A']); sh(dir, ['commit', '-q', '-m', 'list']);
  const inside = { type: 'file', path: path.join(dir, 'words.txt') };
  const r = push(dir, [inside]);
  assert.equal(r.pass, false); assert.match(r.faults[0], /inside the repository/);
  assert.equal(sourceInRepo([makers.file([WORD2])], dir), null);
  fs.writeFileSync(path.join(dir, 'untracked.txt'), `${WORD2}\n`);
  assert.equal(sourceInRepo([{ type: 'file', path: path.join(dir, 'untracked.txt') }], dir), null);
});

test('setup saves the sources in the settings file of this machine, and the settings check accepts them', () => {
  const home = mk('home-');
  const parsed = ['file:/x/list.txt', 'env:/x/.env#PRIV', 'repo:demo-owner/demo-lists:words.txt', 'op:op://v/i/f'].map((t) => parseSourceSpec(t).source);
  assert.deepEqual(parsed.map((s) => s.type), ['file', 'envfile', 'repo', '1password']);
  const r = setup({ home, privateSources: parsed, cli: '/x/cli.mjs', node: '/x/node', env: { ...GIT_ENV, GIT_CONFIG_GLOBAL: path.join(home, 'gitconfig') } });
  const cfg = JSON.parse(fs.readFileSync(path.join(home, 'config.json'), 'utf8'));
  assert.deepEqual(cfg.privateSources, parsed);
  assert.equal(settingsFault(cfg, 'settings'), null);
  assert.ok(r.message.includes('saved on this machine'));
  assert.match(settingsFault({ privateSources: [{ type: 'ftp' }] }, 'settings'), /privateSources/);
  assert.ok(parseSourceSpec('nope').fault);
});
