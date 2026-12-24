import { test } from 'node:test';
import assert from 'node:assert/strict';
import { configRepoName, ownerOfUrl, setupConfigRepo, readConfigRepo, withDefaultList, parseConfig } from '../src/configrepo.mjs';
import { openPrivateList, lineHits } from '../src/wordlist.mjs';

// Made-up names only. The fake gh keeps a small in-memory GitHub.
const OWNER = 'demo-owner';
const FULL = `${OWNER}/${OWNER}-spillproof-config`;
const SECRET = 'zzquux-private-thing';
const SECRET2 = 'zzplugh-other-thing';

function fakeGh({ repo = null, files = {}, createFails = false, reportPublicAfterCreate = false } = {}) {
  const st = { repo, files: { ...files }, calls: [], created: false };
  const gh = (args, input) => {
    st.calls.push(args.join(' '));
    const j = args.join(' ');
    if (args[0] === 'api' && args[1] === `repos/${FULL}`) {
      if (!st.repo) return { status: 1, stdout: '', stderr: 'gh: Not Found (HTTP 404)' };
      return { status: 0, stdout: String(!(st.repo === 'public' || (st.created && reportPublicAfterCreate))), stderr: '' };
    }
    if (args[0] === 'repo' && args[1] === 'create') {
      if (createFails) return { status: 1, stdout: '', stderr: 'HTTP 403: must be an organization admin' };
      st.repo = 'private'; st.created = true; return { status: 0, stdout: '', stderr: '' };
    }
    if (args[0] === 'repo' && args[1] === 'list') return { status: 0, stdout: `${SECRET}\n${SECRET2}\n`, stderr: '' };
    const m = /repos\/[^/]+\/[^/]+\/contents\/(\S+)/.exec(j);
    if (m && args.includes('-X')) {
      if (st.files[m[1]] !== undefined) return { status: 1, stdout: '', stderr: '422' };
      const c = args.find((a) => a.startsWith('content='));
      st.files[m[1]] = Buffer.from(c.slice(8), 'base64').toString('utf8'); return { status: 0, stdout: '', stderr: '' };
    }
    if (m) return st.files[m[1]] !== undefined ? { status: 0, stdout: st.files[m[1]], stderr: '' } : { status: 1, stdout: '', stderr: 'Not Found' };
    return { status: 0, stdout: '', stderr: '' }; // a settings call
  };
  return { gh, st };
}

const run = (g, extra = {}) => {
  const out = [];
  const res = setupConfigRepo({ owner: OWNER, gh: g.gh, confirm: () => true, ask: (c) => c.value === SECRET, host: 'demo-box.example', home: 'demo-person', log: (l) => out.push(l), ...extra });
  return { res, out };
};

test('the default place is <owner>/<owner>-spillproof-config for a person or an organization', () => {
  assert.equal(configRepoName('demo-owner'), FULL);
  assert.equal(configRepoName('bad name'), null);
  assert.equal(ownerOfUrl('git@github.com:demo-owner/app.git'), 'demo-owner');
  assert.equal(ownerOfUrl('https://github.com/demo-org/app'), 'demo-org');
});

test('setup on an account with no config repository makes it private, Actions off, with the default structure', () => {
  const g = fakeGh();
  const { res, out } = run(g);
  assert.equal(res.ok, true); assert.equal(res.changed, true);
  assert.ok(g.st.calls.some((c) => c === `repo create ${FULL} --private`));
  assert.ok(g.st.calls.some((c) => c.includes('actions/permissions') && c.includes('enabled=false')));
  assert.ok(g.st.calls.some((c) => c.includes('has_issues=false') && c.includes('has_wiki=false')));
  assert.deepEqual(Object.keys(g.st.files).sort(), ['README.md', 'exceptions.txt', 'words.txt']);
  assert.ok(g.st.files['words.txt'].includes(SECRET)); // accepted
  assert.ok(!g.st.files['words.txt'].includes(SECRET2)); // not accepted: never written
  assert.ok(!/key|password/i.test(g.st.files['words.txt'].replace(/^#.*$/gm, '')));
  // No entry of a list is in any output.
  assert.ok(!out.join('\n').includes(SECRET) && !out.join('\n').includes(SECRET2));
});

test('setup asks once and makes nothing when the person says no', () => {
  const g = fakeGh();
  const { res } = run(g, { confirm: () => false });
  assert.equal(res.ok, false); assert.equal(g.st.repo, null);
});

test('a second run changes nothing, and an existing file is never overwritten', () => {
  const g = fakeGh({ repo: 'private', files: { 'words.txt': 'mine\n' } });
  const { res } = run(g);
  assert.deepEqual({ ok: res.ok, changed: res.changed }, { ok: true, changed: false });
  assert.ok(!g.st.calls.some((c) => c.includes('-X')));
  assert.equal(g.st.files['words.txt'], 'mine\n');
});

test('nothing is written when GitHub does not report the new repository as private', () => {
  const g = fakeGh({ reportPublicAfterCreate: true });
  const { res } = run(g);
  assert.equal(res.rule, 'config-repo-not-private');
  assert.deepEqual(g.st.files, {});
});

test('no right to make it: setup says which command an administrator runs', () => {
  const g = fakeGh({ createFails: true });
  const { res, out } = run(g);
  assert.equal(res.rule, 'config-repo-create-denied');
  assert.ok(out.join('\n').includes(`gh repo create ${FULL} --private`));
});

test('a public config repository stops setup, the reader and every check', () => {
  const g = fakeGh({ repo: 'public', files: { 'words.txt': `${SECRET}\n` } });
  assert.equal(run(g).res.rule, 'config-repo-public');
  const r = readConfigRepo({ gh: g.gh, owner: OWNER });
  assert.equal(r.rule, 'config-repo-public'); assert.equal(r.wordlistText, undefined);
  assert.ok(!g.st.calls.some((c) => c.includes('contents/'))); // no file was asked for
  const d = withDefaultList({ opts: {}, env: { HOME: '/nowhere' }, remoteUrl: `https://github.com/${OWNER}/app`, gh: g.gh });
  assert.match(d.fault, /^config-repo-public/); assert.ok(!d.fault.includes(SECRET));
});

test('with nothing set the list is read from the default repository, in memory; a set list keeps the old way', () => {
  const g = fakeGh({ repo: 'private', files: { 'words.txt': `# c\n${SECRET}\nre:^zzpat\\d+$\nskipme\n`, 'exceptions.txt': 'skipme | safe to publish\n' } });
  const d = withDefaultList({ opts: {}, env: { HOME: '/nowhere' }, remoteUrl: `git@github.com:${OWNER}/app.git`, gh: g.gh });
  const l = openPrivateList({ text: d.opts.wordlistText }).list;
  assert.ok(lineHits(l, `x ${SECRET} y`));
  assert.ok(!lineHits(l, 'skipme'));
  assert.ok(!d.opts.wordlistText.includes(SECRET)); // hashes only
  assert.equal(d.opts.patternText, '^zzpat\\d+$');
  const kept = withDefaultList({ opts: { wordlist: '/x' }, env: {}, remoteUrl: `https://github.com/${OWNER}/app`, gh: () => { throw new Error('no call'); } });
  assert.equal(kept.opts.wordlist, '/x');
});

test('an exception needs a reason', () => {
  assert.deepEqual(parseConfig('aaa-term\n', 'aaa-term\n').words, ['aaa-term']);
  assert.deepEqual(parseConfig('aaa-term\n', 'aaa-term | because\n').words, []);
  assert.deepEqual(parseConfig('aaa-term\n', 'aaa-term\tbecause\n').words, []);
  assert.deepEqual(parseConfig('aaa-term\n', 'aaa-term\t\n').words, ['aaa-term']);
});

test('a scan reads the list held in memory, and no entry of it is in the output', async () => {
  const fs = await import('node:fs'); const os = await import('node:os'); const path = await import('node:path');
  const { runGate } = await import('../src/gate.mjs');
  const g = fakeGh({ repo: 'private', files: { 'words.txt': `${SECRET}\n` } });
  const d = withDefaultList({ opts: {}, env: { HOME: '/nowhere' }, remoteUrl: `https://github.com/${OWNER}/app`, gh: g.gh });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-cfg-'));
  fs.writeFileSync(path.join(dir, 'a.txt'), `hello ${SECRET} there\n`);
  const res = runGate(dir, { ...d.opts, noGitleaks: true });
  const out = JSON.stringify(res);
  assert.ok(res.findings.length > 0);
  assert.ok(!out.includes(SECRET));
  fs.rmSync(dir, { recursive: true, force: true });
});
