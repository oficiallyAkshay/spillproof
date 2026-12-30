import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readConfigured } from '../src/privaterules.mjs';
import { configRepoName, ownerOfUrl, setupConfigRepo, readConfigRepo, withDefaultList, parseConfig } from '../src/configrepo.mjs';

// Made-up names only. The fake gh keeps a small in-memory GitHub.
const OWNER = 'demo-owner';
const FULL = `${OWNER}/${OWNER}-spillproof-config`;
const SECRET = 'zzquux-private-thing';
const SECRET2 = 'zzplugh-other-thing';

function fakeGh({ repo = null, files = {}, createFails = false, reportPublicAfterCreate = false, listFails = false } = {}) {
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
    if (args[0] === 'repo' && args[1] === 'list') return listFails ? { status: 1, stdout: '', stderr: 'HTTP 502' } : { status: 0, stdout: `${SECRET}\n${SECRET2}\n`, stderr: '' };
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
  assert.equal(ownerOfUrl('https://github.com.example.net/demo-org/app'), null);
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
  assert.equal(r.rule, 'config-repo-public'); assert.equal(r.lines, undefined);
  assert.ok(!g.st.calls.some((c) => c.includes('contents/'))); // no file was asked for
  const d = withDefaultList({ opts: {}, env: { HOME: '/nowhere' }, remoteUrl: `https://github.com/${OWNER}/app`, gh: g.gh });
  assert.match(d.fault, /^config-repo-public/); assert.ok(!d.fault.includes(SECRET));
});

test('with nothing set the list command reads the default repository; a set command keeps its own way', () => {
  const g = fakeGh({ repo: 'private', files: { 'words.txt': `# c\n${SECRET}\nre:^zzpat\\d+$\nskipme\n`, 'exceptions.txt': 'skipme | safe to publish\n' } });
  const r = readConfigRepo({ gh: g.gh, owner: OWNER });
  assert.deepEqual(r.lines, [SECRET.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), SECRET2, '^zzpat\\d+$']); // SECRET2 is a private repository name
  const d = withDefaultList({ opts: {}, env: {}, remoteUrl: `git@github.com:${OWNER}/app.git`, gh: g.gh, cli: '/x/spillproof.mjs', node: '/x/node' });
  assert.equal(d.opts.privateListCommand, `'/x/node' '/x/spillproof.mjs' --config-list ${OWNER}`);
  assert.ok(!d.opts.privateListCommand.includes(SECRET)); // the command names the owner, never a word
  const kept = withDefaultList({ opts: { privateListCommand: 'echo x' }, env: {}, remoteUrl: `https://github.com/${OWNER}/app`, gh: () => { throw new Error('no call'); } });
  assert.equal(kept.opts.privateListCommand, 'echo x');
});

test('an exception needs a reason', () => {
  assert.deepEqual(parseConfig('aaa-term\n', 'aaa-term\n').words, ['aaa-term']);
  assert.deepEqual(parseConfig('aaa-term\n', 'aaa-term | because\n').words, []);
  assert.deepEqual(parseConfig('aaa-term\n', 'aaa-term\tbecause\n').words, []);
  assert.deepEqual(parseConfig('aaa-term\n', 'aaa-term\t\n').words, ['aaa-term']);
});

test('a scan with the default command refuses the private word and prints none of the list', async () => {
  const fs = await import('node:fs'); const os = await import('node:os'); const path = await import('node:path');
  const { runGate } = await import('../src/gate.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-cfg-'));
  fs.writeFileSync(path.join(dir, 'a.txt'), `hello ${SECRET.toUpperCase()} there\n`);
  const res = runGate(dir, { privateListCommand: `printf '%s\\n' '${SECRET}'`, skipSelfCheck: true });
  assert.ok(res.findings.some((f) => f.rule === 'private-word'));
  assert.ok(!JSON.stringify(res).toLowerCase().includes(SECRET.toLowerCase()));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a push uses the lines already read from the config repository and does not read it again through the command', () => {
  const g = fakeGh({ repo: 'private', files: { 'words.txt': `${SECRET}\n` } });
  const d = withDefaultList({ opts: {}, env: {}, remoteUrl: `https://github.com/${OWNER}/app`, gh: g.gh, cli: '/x/spillproof.mjs', node: '/x/node' });
  assert.equal(g.st.calls.length, 5); // the one-call try, then the private check, words.txt, exceptions.txt, the names: once
  assert.equal(d.opts.privateLines.length, 2);
  // the command is a program that cannot answer: held lines still give the list
  const r = readConfigured({ command: 'exit 3', lines: d.opts.privateLines }, {});
  assert.deepEqual(r.lines, d.opts.privateLines);
});

test('the private list is read in one call to GitHub, and a public repository falls back to the refusal', () => {
  const calls = [];
  const reply = (priv) => (args) => {
    calls.push(args[1]);
    if (args[1] === 'graphql') return { status: 0, stdout: JSON.stringify({ data: { repository: { isPrivate: priv, w: { text: `${SECRET}\nre:^zz[0-9]+\n` }, x: null }, o: { repositories: { nodes: [{ name: SECRET2 }, { name: 'ab' }], pageInfo: { hasNextPage: false } } } } }), stderr: '' };
    return { status: 0, stdout: 'false', stderr: '' };
  };
  const r = readConfigRepo({ gh: reply(true), owner: OWNER });
  assert.deepEqual(calls, ['graphql']);
  assert.equal(r.lines.length, 3); // the word, the pattern and the private repository name (a name of 2 letters is left out)
  calls.length = 0;
  const p = readConfigRepo({ gh: reply(false), owner: OWNER });
  assert.equal(p.rule, 'config-repo-public');
  assert.ok(calls.length > 1);
});

test('an answer already read is used as the one call: no second call to GitHub, and a failed answer falls back to the separate reads', () => {
  const g = fakeGh({ repo: 'private', files: { 'words.txt': `${SECRET}\n`, 'exceptions.txt': '' } });
  const first = { status: 0, stdout: JSON.stringify({ data: { repository: { isPrivate: true, w: { text: `${SECRET2}\n` }, x: { text: '' } }, o: { repositories: { nodes: [], pageInfo: { hasNextPage: false } } } } }), stderr: '' };
  const r = readConfigRepo({ gh: g.gh, owner: OWNER, first });
  assert.deepEqual(r.lines, [SECRET2]);
  assert.equal(g.st.calls.length, 0);
  const r2 = readConfigRepo({ gh: g.gh, owner: OWNER, first: { status: 127, stdout: '', stderr: '' } });
  assert.deepEqual(r2.lines, [SECRET, SECRET2]); // SECRET2 is a private repository name from the listing
});

test('startConfigRead gives no answer for an address that is not on GitHub', async () => {
  const { startConfigRead } = await import('../src/configrepo.mjs');
  assert.equal(await startConfigRead({ remoteUrl: '/tmp/some/folder' }), null);
});

test('private repository names join words.txt from the same one call, and exceptions.txt with a reason takes an ordinary-word name out', () => {
  const calls = [];
  const names = [SECRET, 'notes', `${OWNER}-spillproof-config`, 'Notes'];
  const gh = (args) => {
    calls.push(args[1]);
    return { status: 0, stderr: '', stdout: JSON.stringify({ data: {
      repository: { isPrivate: true, w: { text: 'zzword\n' }, x: { text: 'notes\tan ordinary word\n' } },
      o: { repositories: { nodes: names.map((name) => ({ name })), pageInfo: { hasNextPage: false } } } } }) };
  };
  const r = readConfigRepo({ gh, owner: OWNER });
  assert.deepEqual(calls, ['graphql']); // one query
  assert.deepEqual(r.lines, ['zzword', SECRET.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')]); // notes is excepted, the config repository is not a word
  const noReason = readConfigRepo({ gh: (a) => gh(a) && { status: 0, stderr: '', stdout: JSON.stringify({ data: { repository: { isPrivate: true, w: { text: '' }, x: { text: 'notes\n' } }, o: { repositories: { nodes: [{ name: 'notes' }], pageInfo: { hasNextPage: false } } } } }) }, owner: OWNER });
  assert.deepEqual(noReason.lines, ['notes']); // an exception with no reason is ignored
});

test('more than one page of private repositories reads the names from a listing', () => {
  const calls = [];
  const gh = (args) => {
    calls.push(args[0]);
    if (args[0] === 'repo') return { status: 0, stderr: '', stdout: `${SECRET}\n${SECRET2}\n` };
    return { status: 0, stderr: '', stdout: JSON.stringify({ data: { repository: { isPrivate: true, w: { text: '' }, x: null }, o: { repositories: { nodes: [{ name: 'first-page' }], pageInfo: { hasNextPage: true } } } } }) };
  };
  const r = readConfigRepo({ gh, owner: OWNER });
  assert.deepEqual(calls, ['api', 'repo']);
  assert.deepEqual(r.lines, [SECRET, SECRET2]);
});

test('a GitHub that does not answer in time stops the read once, with a clear reason, and the count of waits and retries is returned', async () => {
  const { readConfigRepo, TIMED_OUT } = await import('../src/configrepo.mjs');
  let calls = 0;
  const gh = () => { calls++; return { status: TIMED_OUT, stdout: '', stderr: '' }; };
  const r = readConfigRepo({ gh, owner: 'someone' });
  assert.equal(r.rule, 'config-repo-timeout'); assert.match(r.why, /did not answer in time/);
  assert.equal(calls, 1);
  assert.equal(r.stats.waits, 1);
});

test('a silent listing fails the push and never passes it unread', async () => {
  const { readConfigRepo, TIMED_OUT } = await import('../src/configrepo.mjs');
  const calls = [];
  const gh = (args) => { calls.push(args[0]); return args[0] === 'repo' ? { status: TIMED_OUT, stdout: '', stderr: '' } : { status: 0, stdout: JSON.stringify({ data: { repository: null } }), stderr: '' }; };
  const r = readConfigRepo({ gh, owner: 'someone' });
  assert.ok(r.rule, JSON.stringify(r));
  assert.equal(r.lines, undefined);
});

test('a failed listing of private repository names is a stop, never an empty name list', () => {
  const g = fakeGh({ repo: 'private', files: { 'words.txt': `${SECRET}\n` }, listFails: true });
  const r = readConfigRepo({ gh: g.gh, owner: OWNER, first: { status: 127, stdout: '', stderr: '' } });
  assert.equal(r.lines, undefined);
  assert.equal(r.rule, 'config-repo-names-unreadable');
  assert.ok(!r.why.includes('\n'));
});
