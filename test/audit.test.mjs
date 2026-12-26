// The whole-repository audit: a folder or a GitHub repository, with one made-up leak in each place it reads.
// GitHub is a fake `gh` that answers like the API; every address and key-like value is put together while the test runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { runAudit, auditLines, parseTarget } from '../src/audit.mjs';
import { mk, sh, GIT_ENV, fixturePack } from './helpers.mjs';

const ADDR = ['192', '168', '7', '9'].join('.');
const CLI = path.join(ROOT, 'bin', 'spillproof.mjs');
const OK = { name: 'test-bot', email: 'test-bot@users.noreply.github.com' };
const PERSON = { name: 'Rowan Vale', email: ['rowan.vale', 'quillfeather.net'].join('@') };
const env = { ...GIT_ENV, PATH: process.env.PATH };

// A png whose text chunk holds an author: hidden data in a picture.
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); return Buffer.concat([len, Buffer.from(type), data, Buffer.alloc(4)]); };
const png = (withMeta) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', Buffer.alloc(13)), ...(withMeta ? [chunk('tEXt', Buffer.from('Author\0someone'))] : []), chunk('IEND', Buffer.alloc(0))]);

// The repository: a leak in a file, in an old version of a file, in a commit message, in a person's identity, on a side branch and in a tag.
function leakyRepo() {
  const d = mk('audit-repo-');
  sh(d, ['init', '-q', '-b', 'main']);
  fs.mkdirSync(path.join(d, 'src'));
  fs.writeFileSync(path.join(d, 'src', 'a.mjs'), `export const host = "${ADDR}";\n`);
  fs.writeFileSync(path.join(d, 'old.mjs'), `export const old = "${ADDR}";\n`);
  sh(d, ['add', '-A']); sh(d, ['commit', '-q', '-m', 'first'], OK);
  sh(d, ['rm', '-q', 'old.mjs']); sh(d, ['commit', '-q', '-m', `reach ${ADDR}`], OK);
  fs.writeFileSync(path.join(d, 'b.mjs'), 'export const b = 1;\n'); sh(d, ['add', 'b.mjs']); sh(d, ['commit', '-q', '-m', 'by a person'], PERSON);
  sh(d, ['checkout', '-q', '-b', 'side']);
  fs.writeFileSync(path.join(d, 'side.mjs'), `export const side = "${ADDR}";\n`); sh(d, ['add', 'side.mjs']); sh(d, ['commit', '-q', '-m', 'side'], OK);
  sh(d, ['checkout', '-q', 'main']);
  sh(d, ['tag', '-a', 'v1', '-m', `release ${ADDR}`], OK);
  return d;
}
const cleanRepo = () => { const d = mk('audit-clean-'); sh(d, ['init', '-q', '-b', 'main']); fs.writeFileSync(path.join(d, 'a.mjs'), 'export const a = 1;\n'); sh(d, ['add', '-A']); sh(d, ['commit', '-q', '-m', 'add a'], OK); return d; };
const cloneOf = (src) => (full, dest) => ({ status: spawnSync('git', ['clone', '-q', src, dest], { env, encoding: 'utf8' }).status });

// A fake gh: `issues` and the other lists, each a list of arrays as the jq prints them, one line each.
function fakeGh({ lists = {}, assets = {}, fail = [] } = {}) {
  const calls = [];
  const gh = (args) => {
    const ep = args[2].split('?')[0].replace(/^repos\/[^/]+\/[^/]+\//, '');
    calls.push(ep);
    const key = /^pulls\/\d+\/reviews$/.test(ep) ? `reviews:${ep.split('/')[1]}` : ep;
    if (fail.includes(key)) return { status: 1, stdout: '', stderr: 'HTTP 502: bad gateway' };
    return { status: 0, stdout: (lists[key] || []).map((i) => JSON.stringify(i)).join('\n'), stderr: '' };
  };
  gh.bytes = (args) => { const id = args.at(-1).split('/').pop(); return assets[id] ? { status: 0, stdout: assets[id] } : { status: 1, stdout: null }; };
  gh.calls = calls;
  return gh;
}
const IMG_URL = 'https://github.com/user-attachments/assets/00000000-0000-0000-0000-000000000001';
const leakyGh = (extra = {}) => fakeGh({
  lists: {
    issues: [[1, 'an issue', `text ${ADDR}`, false], [2, 'a closed pull request', `text ${ADDR}`, true], [3, 'a picture', `![shot](${IMG_URL})`, true]],
    'issues/comments': [[10, `comment ${ADDR}`]],
    'pulls/comments': [[20, `inline ${ADDR}`]],
    'reviews:2': [[30, `review ${ADDR}`]],
    'reviews:3': [],
    comments: [[40, `commit comment ${ADDR}`]],
    releases: [[100, 'v1', 'one', `notes ${ADDR}`, [[501, 'notes.txt'], [502, 'logo.png']]]],
    ...extra.lists,
  },
  assets: { 501: Buffer.from(`file ${ADDR}\n`), 502: png(true), ...extra.assets },
  fail: extra.fail || [],
});
const opts = () => ({ packList: fixturePack, findingsDir: mk('audit-find-') });
const audit = (src, gh, more = {}) => runAudit({ target: 'owner/name', opts: opts(), gh, clone: cloneOf(src), fetchBytes: () => png(true), findingsDir: mk('audit-state-'), ...more });
const whereOf = (res) => res.findings.map((f) => `${f.rule} ${f.where}`);

test('a repository with one made-up leak in each place gets a find for each, and the output holds none of the text', () => {
  const src = leakyRepo();
  const res = audit(src, leakyGh());
  assert.equal(res.pass, false); assert.deepEqual(res.unreadable, []);
  const w = whereOf(res);
  const has = (re) => assert.ok(w.some((x) => re.test(x)), `a find for ${re}: ${w.join(' | ')}`);
  has(/^private-ip src\/a\.mjs$/);                       // a file
  has(/^private-ip history:[0-9a-f]{8}:old\.mjs$/);      // an old version of a file
  has(/^private-ip commit:[0-9a-f]{8}$/);                // a commit message
  has(/^identity commit:[0-9a-f]{8}$/);                  // a commit identity
  has(/^private-ip history:[0-9a-f]{8}:side\.mjs$/);     // another branch
  has(/^private-ip tag:[0-9a-f]{8}$/);                   // a tag
  has(/^private-ip issue:1:body$/);                      // issue text
  has(/^private-ip pull-request:2:body$/);               // a closed pull request
  has(/^private-ip comment:10$/);                        // a comment
  has(/^private-ip review-comment:20$/);                 // an inline review comment
  has(/^private-ip review:2:30$/);                       // a review
  has(/^private-ip commit-comment:40$/);                 // a commit comment
  has(/^private-ip release:v1:body$/);                   // a release text
  has(/^private-ip release:v1:asset:notes\.txt$/);       // a release file
  has(/^image-metadata release:v1:asset:logo\.png$/);    // a release image's hidden data
  has(/^image-metadata image:pull-request:3:body$/);     // an image shown in a pull request text
  const out = [...auditLines(res), JSON.stringify(res)].join('\n');
  assert.ok(!out.includes(ADDR) && !out.includes('someone'), 'no found text is printed');
  assert.match(auditLines(res)[0], /^FAIL \(\d+ finds\)$/);
  assert.equal(auditLines(res)[1], 'rule\twhere\tcount');
});

test('a clean repository gets no find and a clean verdict', () => {
  const res = audit(cleanRepo(), fakeGh({ lists: { issues: [[1, 'a title', 'a body', false]], releases: [[1, 'v1', 'one', 'notes', [[7, 'logo.png']]]] }, assets: { 7: png(false) } }));
  assert.deepEqual(res.unreadable, []); assert.deepEqual(res.findings, []);
  assert.equal(res.pass, true); assert.deepEqual(auditLines(res), ['CLEAN']);
});

test('a part that cannot be read fails the audit and is named, never counted as clean', () => {
  const res = audit(cleanRepo(), fakeGh({ fail: ['releases'] }));
  assert.equal(res.pass, false); assert.deepEqual(res.findings, []);
  assert.deepEqual(res.unreadable.map((u) => u.part), ['releases']);
  assert.match(auditLines(res).join('\n'), /^not read\treleases\t/m); assert.match(auditLines(res)[0], /^FAIL \(1 part not read\)$/);
  // a review list, a release file and an image that cannot be fetched are each named too
  const r2 = audit(cleanRepo(), leakyGh({ lists: { 'reviews:2': [] }, fail: ['reviews:3'], assets: { 502: undefined } }), { fetchBytes: () => null });
  const parts = r2.unreadable.map((u) => u.part);
  assert.ok(parts.includes('reviews') && parts.includes('releases') && parts.includes('images'), parts.join());
  // a packed release file this audit cannot open
  const r3 = audit(cleanRepo(), fakeGh({ lists: { releases: [[1, 'v1', 'one', 'notes', [[7, 'bundle.7z']]]] }, assets: { 7: Buffer.from('xx') } }));
  assert.ok(r3.unreadable.some((u) => u.part === 'releases' && /bundle\.7z/.test(u.why)));
  // a repository that cannot be cloned
  const r4 = runAudit({ target: 'owner/name', opts: opts(), gh: fakeGh(), clone: () => ({ status: 1 }), fetchBytes: () => null, findingsDir: mk('audit-state-') });
  assert.deepEqual(r4.unreadable.map((u) => u.part), ['files-and-history']); assert.equal(r4.pass, false);
});

test('a run that stopped goes on from the parts it finished', () => {
  const src = cleanRepo(); const dir = mk('audit-state-');
  const first = fakeGh({ fail: ['releases'] });
  const a = runAudit({ target: 'owner/name', opts: opts(), gh: first, clone: cloneOf(src), fetchBytes: () => null, findingsDir: dir });
  assert.equal(a.pass, false); assert.equal(first.calls.filter((c) => c === 'issues').length, 1);
  const second = fakeGh(); const lines = [];
  const b = runAudit({ target: 'owner/name', opts: opts(), gh: second, clone: cloneOf(src), fetchBytes: () => null, findingsDir: dir, resume: true, log: (l) => lines.push(l) });
  assert.equal(b.pass, true); assert.equal(second.calls.includes('issues'), false, 'a part that was read is not read again');
  assert.ok(lines.some((l) => /issues: kept/.test(l)) && lines.some((l) => /\[\d\/8\] releases$/.test(l)), 'progress shows each part');
});

test('the audit changes nothing in the repository it reads', () => {
  const d = leakyRepo(); fs.writeFileSync(path.join(d, 'loose.txt'), 'x\n');
  const snap = () => [sh(d, ['for-each-ref']), sh(d, ['status', '--porcelain']), fs.readdirSync(d).join()].join('\n');
  const before = snap();
  spawnSync('node', [CLI, '--audit', d, '--json'], { encoding: 'utf8', env: { ...env, SPILLPROOF_FINDINGS_DIR: mk('f-') } });
  assert.equal(snap(), before);
});

test('the command prints one line and a table, a machine form with the same finds, and an exit code for clean, finds and unread', () => {
  const run = (target, ...flags) => spawnSync('node', [CLI, '--audit', target, ...flags], { encoding: 'utf8', env: { ...env, SPILLPROOF_FINDINGS_DIR: mk('f-') } });
  const clean = run(cleanRepo());
  assert.equal(clean.status, 0); assert.equal(clean.stdout.split('\n')[0], 'CLEAN');
  const d = leakyRepo();
  const bad = run(d); assert.equal(bad.status, 1);
  const lines = bad.stdout.split('\n');
  assert.match(lines[0], /^FAIL \(\d+ finds?\)$/); assert.equal(lines[1], 'rule\twhere\tcount');
  assert.ok(lines.includes('private-ip\tsrc/a.mjs\t1') || lines.some((l) => /^private-ip\tsrc\/a\.mjs\t\d+$/.test(l)));
  assert.ok(!bad.stdout.includes(ADDR));
  const j = JSON.parse(run(d, '--json').stdout);
  assert.equal(j.pass, false); assert.equal(j.finds, Number(/\((\d+) find/.exec(lines[0])[1]));
  assert.deepEqual(j.findings.map((f) => `${f.rule}\t${f.where}\t${f.count}`), lines.slice(2).filter((l) => !l.startsWith('note:') && l)); 
  const missing = run(path.join(d, 'nope')); assert.equal(missing.status, 2);
  assert.equal(run('not a repository').status, 2);
});

test('a target is a folder, an owner/name, or a GitHub address', () => {
  assert.equal(parseTarget(cleanRepo()).kind, 'folder');
  for (const t of ['owner/name', 'https://github.com/owner/name', 'https://github.com/owner/name.git', 'git@github.com:owner/name.git']) assert.deepEqual(parseTarget(t), { kind: 'github', full: 'owner/name' });
  assert.ok(parseTarget('owner/name/extra').fault); assert.ok(parseTarget('').fault);
});

test('a file kept in two places and changed many times is read once: each distinct line is met once, and the leak is found once', async () => {
  const { readHistory } = await import('../src/history.mjs');
  const d = mk('audit-big-'); sh(d, ['init', '-q', '-b', 'main']);
  fs.mkdirSync(path.join(d, 'docs'));
  const rows = (n) => Array.from({ length: n }, (_, i) => `  "row-${i}": ${i},`).join('\n');
  for (let v = 1; v <= 6; v++) {
    const body = `{\n${rows(40 + v)}\n${v === 3 ? `  "host": "${ADDR}",\n` : ''}  "end": 0\n}\n`;
    fs.writeFileSync(path.join(d, 'data.json'), body); fs.writeFileSync(path.join(d, 'docs', 'data.json'), body);
    sh(d, ['add', '-A']); sh(d, ['commit', '-q', '-m', `v${v}`], OK);
  }
  const shas = sh(d, ['rev-list', '--all']).trim().split('\n');
  const met = [];
  const h = readHistory(d, shas, { onAdded: (label, line, text) => met.push(text) });
  assert.equal(h.fault, undefined);
  assert.equal(met.length, new Set(met).size, 'a line is met once');
  assert.ok(h.pairs <= 6 * 1 + 1, `the two places are one change each, not two (${h.pairs})`);
  const res = runAudit({ target: d, opts: {}, findingsDir: mk('f-') });
  assert.equal(res.pass, false);
  assert.equal(res.findings.filter((f) => f.rule === 'private-ip').reduce((s, f) => s + f.count, 0) > 0, true);
});

test('gitleaks runs on 2 cores at low priority in an audit', () => {
  const d = cleanRepo(); const log = path.join(mk('lim-'), 'log');
  const fake = path.join(path.dirname(log), 'gl.sh');
  fs.writeFileSync(fake, `#!/bin/sh\nwhile [ $# -gt 0 ]; do [ "$1" = "--report-path" ] && out="$2"; shift; done\necho "$GOMAXPROCS $(ps -o ni= -p $$ | tr -d ' ')" >> '${log}'\n: > "$out"\n`, { mode: 0o755 });
  const r = spawnSync('node', [CLI, '--audit', d, '--json'], { encoding: 'utf8', env: { ...env, SPILLPROOF_GITLEAKS: fake, SPILLPROOF_FINDINGS_DIR: mk('f-') } });
  assert.ok(fs.existsSync(log), r.stdout + r.stderr);
  for (const l of fs.readFileSync(log, 'utf8').trim().split('\n')) assert.equal(l, '2 19');
});

// A made-up disk image in the UDIF layout: one block map of the given chunks, then the plist and the 512-byte trailer.
function makeDmg(chunks, { encrypted = false } = {}) {
  const bodies = chunks.map((c) => c.body); const offs = []; let pos = 0;
  for (const b of bodies) { offs.push(pos); pos += b.length; }
  const mish = Buffer.alloc(204 + 40 * (chunks.length + 1)); mish.write('mish', 0, 'latin1'); mish.writeUInt32BE(chunks.length + 1, 200);
  chunks.forEach((c, i) => { const o = 204 + i * 40; mish.writeUInt32BE(c.type, o); mish.writeBigUInt64BE(BigInt(i), o + 8); mish.writeBigUInt64BE(1n, o + 16); mish.writeBigUInt64BE(BigInt(offs[i]), o + 24); mish.writeBigUInt64BE(BigInt(c.body.length), o + 32); });
  mish.writeUInt32BE(0xffffffff, 204 + chunks.length * 40);
  const xml = Buffer.from(`<plist><dict><key>resource-fork</key><dict><key>blkx</key><array><dict><key>Data</key><data>${mish.toString('base64')}</data></dict></array></dict></dict></plist>`);
  const koly = Buffer.alloc(512); koly.write('koly', 0, 'latin1'); koly.writeBigUInt64BE(BigInt(pos), 216); koly.writeBigUInt64BE(BigInt(xml.length), 224);
  const out = Buffer.concat([...bodies, xml, koly]);
  if (encrypted) out.write('encrcdsa', 0, 'latin1');
  return out;
}
const sector = (s) => Buffer.concat([Buffer.from(s), Buffer.alloc(512 - s.length)]);
const rel = (r) => ({ ...r, unreadable: r.unreadable.filter((u) => u.part === 'releases') });
const dmgGh = (buf) => fakeGh({ lists: { releases: [[1, 'v1', 'one', 'notes', [[7, 'App.dmg']]]] }, assets: { 7: buf } });

test('a release disk image is opened and read, and an unreadable one is still named', async () => {
  const zlib = await import('node:zlib');
  const clean = makeDmg([{ type: 1, body: sector('hello') }, { type: 0x80000005, body: zlib.deflateSync(sector('more text')) }]);
  const ok = rel(audit(cleanRepo(), dmgGh(clean)));
  assert.deepEqual(ok.unreadable, []); assert.deepEqual(ok.findings, []);
  const leaky = makeDmg([{ type: 0x80000005, body: zlib.deflateSync(sector(`inside ${ADDR}`)) }]);
  const bad = rel(audit(cleanRepo(), dmgGh(leaky)));
  assert.deepEqual(bad.unreadable, []); assert.ok(bad.findings.length > 0, 'a leak inside the image is found'); assert.ok(bad.findings.every((f) => f.where.includes('App.dmg')));
  const odd = audit(cleanRepo(), dmgGh(makeDmg([{ type: 0x80000004, body: sector('x') }])));
  assert.ok(odd.unreadable.some((u) => /App\.dmg.*not opened here/.test(u.why)));
  assert.ok(audit(cleanRepo(), dmgGh(makeDmg([{ type: 1, body: sector('x') }], { encrypted: true }))).unreadable.some((u) => /encrypted/.test(u.why)));
  assert.ok(audit(cleanRepo(), dmgGh(Buffer.from('not an image'))).unreadable.some((u) => /App\.dmg/.test(u.why)));
});
