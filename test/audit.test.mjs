// The whole-repository audit: a folder or a GitHub repository, with one made-up leak in each place it reads.
// GitHub is a fake `gh` that answers like the API; every address and key-like value is put together while the test runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../src/selfcheck.mjs';
import { GITLEAKS } from '../src/gitleaks.mjs';
import { runAudit, auditLines, parseTarget } from '../src/audit.mjs';
import { readFiles, scanPrint } from '../src/asset.mjs';
import { addAll } from '../src/gate.mjs';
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
  gh.bytes = (args) => { const id = args.at(-1).split('/').pop(); calls.push(`file ${id}`); return assets[id] ? { status: 0, stdout: assets[id] } : { status: 1, stdout: null }; };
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
  chunks.forEach((c, i) => { const o = 204 + i * 40; mish.writeUInt32BE(c.type, o); mish.writeBigUInt64BE(BigInt(i), o + 8); mish.writeBigUInt64BE(BigInt(c.sectors || 1), o + 16); mish.writeBigUInt64BE(BigInt(offs[i]), o + 24); mish.writeBigUInt64BE(BigInt(c.body.length), o + 32); });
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

// An .xz stream made while the test runs: real LZMA2 packing by python's lzma module when it is there, and always one
// with stored (uncompressed) LZMA2 chunks built by hand.
function xzStored(data) {
  const head = Buffer.from([0xfd, 0x37, 0x7a, 0x58, 0x5a, 0, 0, 1, 0, 0, 0, 0]);
  const blockHdr = Buffer.from([2, 0, 0x21, 1, 0x16, 0, 0, 0, 0, 0, 0, 0]);
  const chunk = Buffer.concat([Buffer.from([1, (data.length - 1) >> 8, (data.length - 1) & 255]), data, Buffer.from([0])]);
  return Buffer.concat([head, blockHdr, chunk]);
}
function xzPacked(data) {
  const r = spawnSync('python3', ['-I', '-c', 'import sys,lzma;sys.stdout.buffer.write(lzma.compress(sys.stdin.buffer.read(),format=lzma.FORMAT_XZ,check=lzma.CHECK_NONE))'], { input: data });
  return r.status === 0 && r.stdout.length ? r.stdout : null;
}


test('a disk image with LZMA blocks is read and a planted key in it is refused', () => {
  const plain = sector(`inside ${ADDR}`);
  const many = Buffer.concat([plain, ...Array.from({ length: 7 }, (_, i) => sector(`line ${i} of some text that repeats`))]);
  const kinds = [['stored', xzStored(plain)]];
  const packed = xzPacked(plain); if (packed) kinds.push(['packed', packed]);
  const packedMany = xzPacked(many); if (packedMany) kinds.push(['packed-many', packedMany]);
  for (const [name, xz] of kinds) {
    const sectors = name === 'packed-many' ? 8 : 1;
    const dmg = makeDmg([{ type: 0x80000008, body: xz, sectors }]);
    const r = rel(audit(cleanRepo(), dmgGh(dmg)));
    assert.deepEqual(r.unreadable, [], name); assert.ok(r.findings.length > 0, `${name}: the key inside is found`);
    assert.ok(r.findings.every((f) => f.where.includes('App.dmg')));
  }
  const clean = rel(audit(cleanRepo(), dmgGh(makeDmg([{ type: 0x80000008, body: xzStored(sector('hello')) }]))));
  assert.deepEqual(clean.unreadable, []); assert.deepEqual(clean.findings, []);
  const broken = audit(cleanRepo(), dmgGh(makeDmg([{ type: 0x80000008, body: Buffer.from('not an xz stream at all') }])));
  assert.ok(broken.unreadable.some((u) => /App\.dmg.*damaged block/.test(u.why)));
});

test('a disk image with an unknown block kind is reported as unread with its kind', () => {
  const r = audit(cleanRepo(), dmgGh(makeDmg([{ type: 0x80000007, body: sector('x') }])));
  assert.ok(r.unreadable.some((u) => /App\.dmg.*not opened here \(0x80000007\)/.test(u.why)));
});

const digestOf = (b) => `sha256:${crypto.createHash('sha256').update(b).digest('hex')}`;
test('a release file is read once: the same content is not downloaded again, in this run or the next, and its find still counts for each release', () => {
  const leak = Buffer.from(`file ${ADDR}\n`); const plain = Buffer.from('plain\n');
  const rel = (n, id, b, digest = digestOf(b), name = 'notes.txt') => [n, `v${n}`, 'one', 'notes', [[id, name, digest]]];
  const src = cleanRepo(); const dir = mk('audit-state-');
  const go = (releases, assets) => { const gh = fakeGh({ lists: { releases }, assets }); const res = audit(src, gh, { findingsDir: dir }); return { res, read: gh.calls.filter((c) => c.startsWith('file ')) }; };
  const places = (r) => r.res.findings.map((f) => f.where).sort();
  const first = go([rel(1, 501, leak), rel(2, 502, leak), rel(3, 503, plain)], { 501: leak, 502: leak, 503: plain });
  assert.deepEqual(first.read, ['file 501', 'file 503']);
  assert.deepEqual(places(first), ['release:v1:asset:notes.txt', 'release:v2:asset:notes.txt']);
  // The next run reads only what is new: another content under a known name, and a known content under a new name (the name decides how it is opened).
  const next = go([rel(1, 501, leak), rel(2, 502, leak), rel(3, 503, leak), rel(4, 504, plain, digestOf(plain)), rel(5, 505, plain, digestOf(plain), 'b.txt')], { 504: plain, 505: plain });
  assert.deepEqual(next.read, ['file 505']);
  assert.equal(places(next).length, 3);
  // No digest, or bytes that are not the ones GitHub named: read each time.
  const odd = () => go([rel(6, 506, leak, null, 'c.txt'), rel(7, 507, leak, digestOf(Buffer.from('other')), 'd.txt')], { 506: leak, 507: leak }).read;
  assert.deepEqual(odd(), ['file 506', 'file 507']); assert.deepEqual(odd(), ['file 506', 'file 507']);
  const saved = fs.readdirSync(dir).find((f) => f.startsWith('read-'));
  assert.equal(fs.statSync(path.join(dir, saved)).mode & 0o777, 0o600);
  assert.ok(!fs.readFileSync(path.join(dir, saved), 'utf8').includes(ADDR), 'no found text is kept');
});

test('a file that could not be read is never kept as read', () => {
  const packed = Buffer.from('xx'); const dir = mk('audit-state-'); const src = cleanRepo();
  const go = () => audit(src, fakeGh({ lists: { releases: [[1, 'v1', 'one', 'notes', [[7, 'bundle.7z', digestOf(packed)]]]] }, assets: { 7: packed } }), { findingsDir: dir });
  for (const r of [go(), go()]) assert.ok(r.unreadable.some((u) => /bundle\.7z/.test(u.why)));
});

test('new rules, a new private list or a line cut short make the files be read again', () => {
  const dir = mk('read-'); const b = Buffer.from('x'); const d = digestOf(b);
  const open = (print) => readFiles({ dir, name: 'owner/name', print });
  open('one').add(d, 'a.txt', b, [['private-ip', '!in']]);
  assert.deepEqual(open('one').get(d, 'a.txt'), [['private-ip', '!in']]);
  assert.equal(open('two').get(d, 'a.txt'), undefined);
  assert.equal(open('one').get(d, 'a.txt'), undefined, 'an older record does not come back');
  open('one').add(d, 'a.txt', b, []);
  const f = path.join(dir, fs.readdirSync(dir)[0]); fs.appendFileSync(f, '["cut');
  open('one').add(d, 'b.txt', b, []);
  assert.deepEqual([open('one').get(d, 'a.txt'), open('one').get(d, 'b.txt')], [[], []]);
  assert.notEqual(scanPrint({ extraToml: 'a' }), scanPrint({ extraToml: 'b' }));
  assert.equal(scanPrint({ extraToml: 'a' }), scanPrint({ extraToml: 'a' }));
  const rule = path.join(dir, 'r.toml'); fs.writeFileSync(rule, '1'); const before = scanPrint({ files: [rule] }); fs.writeFileSync(rule, '2');
  assert.notEqual(scanPrint({ files: [rule] }), before);
});

test('an audit with more finds than a call can take as arguments ends with its count', () => {
  const dir = mk('audit-many-'); const N = 200000;
  const findings = Array.from({ length: N }, () => ({ rule: 'private-ip', file: 'release:v1:asset:a.zip' }));
  const read = (over) => { const r = runAudit({ target: 'o/r', gh: fakeGh(), clone: cloneOf(cleanRepo()), fetchBytes: () => null, env, findingsDir: dir, ...over }); return r.findings.reduce((n, f) => n + f.count, 0); };
  assert.equal(read(), 0);
  // The finds of a part that an earlier run finished join the list the same way as those of a part read now.
  const parts = ['files-and-history', 'issues', 'comments', 'review-comments', 'reviews', 'commit-comments', 'images'];
  const done = Object.fromEntries([...parts.map((p) => [p, { findings: [], data: { images: [] } }]), ['releases', { findings, data: { images: [] } }]]);
  fs.writeFileSync(path.join(dir, `audit-${crypto.createHash('sha1').update('o/r').digest('hex').slice(0, 12)}.json`), JSON.stringify({ done }));
  assert.equal(read({ resume: true }), N);
  const list = []; addAll(list, findings); assert.equal(list.length, N);
});

test('release files are read several at a time with the same finds as one after the other, and each read file is kept', () => {
  const leak = Buffer.from(`file ${ADDR}\n`); const plain = Buffer.from('plain\n');
  const files = { 501: leak, 502: plain, 503: plain, 504: leak, 505: plain, 506: plain };
  const bin = mk('audit-bin-'); const store = mk('audit-store-');
  for (const [id, b] of Object.entries(files)) fs.writeFileSync(path.join(store, id), b);
  // A fake gh program for the helper processes: it prints the file whose id ends the endpoint, or fails for an unknown one.
  fs.writeFileSync(path.join(bin, 'gh'), `#!/bin/sh\nfor a; do last=$a; done\nid=\${last##*/}\n[ -f "${store}/$id" ] || exit 1\ncat "${store}/$id"\n`, { mode: 0o755 });
  const releases = Object.keys(files).map((id, i) => [i + 1, `v${i + 1}`, 'one', 'notes', [[Number(id), 'notes.txt', digestOf(files[id])]]]);
  releases.push([9, 'v9', 'one', 'notes', [[999, 'gone.txt', digestOf(plain)]]]);
  const run = (parallel, dir) => { const gh = fakeGh({ lists: { releases }, assets: files }); gh.parallel = parallel; const res = audit(cleanRepo(), gh, { findingsDir: dir, wait: () => {}, env: { ...env, PATH: `${bin}:${process.env.PATH}` } }); return { res, read: gh.calls.filter((c) => c.startsWith('file ')) }; };
  const one = run(false, mk('audit-state-'));
  const dir = mk('audit-state-');
  const many = run(true, dir);
  assert.deepEqual(many.read, [], 'the helper processes download, not the injected reader');
  assert.deepEqual(many.res.findings, one.res.findings);
  assert.deepEqual(many.res.unreadable.map((u) => u.why), one.res.unreadable.map((u) => u.why));
  assert.equal(many.res.findings.length, 2);
  // The files read are kept: the next run (even in one process) downloads only the one that could not be read.
  const again = run(false, dir);
  assert.deepEqual([...new Set(again.read)], ['file 999'], 'only the one that could not be read is asked for again (three tries)');
  assert.deepEqual(again.res.findings, one.res.findings);
});

// The comment of GitHub's code-scanning bot: a rule title, one sentence and a link to the repository's own code-scanning page.
test('the link of a code-scanning comment to the repository\'s own public page is not a private word, and the word elsewhere still is', () => {
  const word = ['quill', 'moor'].join('');
  const list = path.join(mk('audit-list-'), 'list'); fs.writeFileSync(list, `${word}\n`);
  const link = `https://github.com/rowan-vale-org/${word}-web/security/code-scanning/12`;
  const comment = `## Useless assignment to local variable\n\nThis assignment to a local variable is never used. [Show more details](${link})`;
  const run = (text) => runAudit({ target: `rowan-vale-org/${word}-web`, opts: { ...opts(), privateListCommand: `cat ${list}` }, gh: fakeGh({ lists: { 'pulls/comments': [[20, text]] } }), clone: cloneOf(cleanRepo()), fetchBytes: () => null, findingsDir: mk('audit-state-') });
  const words = (r) => r.findings.filter((f) => f.rule === 'private-word');
  assert.equal(words(run(comment)).length, 0);
  assert.ok(words(run(`${comment}\n\nsee ${word} here`)).length > 0);
  assert.ok(words(run(`${comment}\n\nhttps://github.com/rowan-vale-org/${word}-web-extra/pull/1`)).length > 0);
  assert.ok(words(run(`https://github.com/other-org/${word}-web/security/code-scanning/12`)).length > 0);
});

test('an audit with a start time reads only the commits and files after it, and the lists GitHub can cut by time', () => {
  const d = mk('audit-since-'); sh(d, ['init', '-q', '-b', 'main']);
  const at = (date) => ({ GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
  fs.writeFileSync(path.join(d, 'old.mjs'), `export const old = "${ADDR}";\n`); sh(d, ['add', '-A']); sh(d, ['commit', '-q', '-m', 'first'], OK, at('2026-01-01T00:00:00Z'));
  fs.writeFileSync(path.join(d, 'new.mjs'), 'export const n = 1;\n'); sh(d, ['add', '-A']); sh(d, ['commit', '-q', '-m', 'second'], OK, at('2026-12-30T00:00:00Z'));
  const full = audit(d, fakeGh());
  assert.ok(full.findings.length > 0, 'a full read finds the old leak');
  const gh = fakeGh();
  const res = runAudit({ target: 'owner/name', opts: { ...opts(), since: '2026-12-01T00:00:00.000Z' }, gh, clone: cloneOf(d), fetchBytes: () => png(true), findingsDir: mk('audit-state-') });
  assert.deepEqual(whereOf(res), [], 'the old leak is not read again');
  assert.ok(res.notes.some((n) => /read only what changed since/.test(n)));
});

// A gh that answers as `inner` does, except that the named reads fail first with the given message, a number of times.
const flaky = (inner, faults) => {
  const seen = {};
  const gh = (args) => {
    const ep = args[2].split('?')[0].replace(/^repos\/[^/]+\/[^/]+\//, '');
    const key = /^pulls\/\d+\/reviews$/.test(ep) ? `reviews:${ep.split('/')[1]}` : ep;
    const f = faults[key];
    if (f && (seen[key] = (seen[key] || 0) + 1) <= f.times) return { status: 1, stdout: '', stderr: f.stderr };
    return inner(args);
  };
  gh.bytes = inner.bytes; gh.seen = seen;
  return gh;
};
const noWait = { wait: () => {} };

test('a read that GitHub refused for a limit or a fault that passes is tried again and the text is read', () => {
  // unread before: one refused read of the reviews of a pull request named the whole part as not read
  const limited = { times: 2, stderr: 'gh: API rate limit exceeded for user (HTTP 403)' };
  const gh = flaky(leakyGh(), { 'reviews:2': limited, issues: { times: 1, stderr: 'HTTP 502: bad gateway' } });
  const res = audit(cleanRepo(), gh, noWait);
  assert.deepEqual(res.unreadable, []); assert.deepEqual(res.unreadableBy, {});
  assert.ok(whereOf(res).includes('private-ip review:2:30'), 'the review is read now');
  assert.ok(res.notes.some((n) => /3 GitHub reads were tried again/.test(n)), res.notes.join('|'));
  // a read that keeps failing is still named, with its reason, and the repository is not clean
  const stuck = audit(cleanRepo(), flaky(leakyGh(), { 'reviews:2': { times: 99, stderr: 'gh: API rate limit exceeded (HTTP 403)' } }), noWait);
  assert.equal(stuck.pass, false);
  assert.deepEqual(stuck.unreadable.map((u) => u.part), ['reviews']); assert.deepEqual(stuck.unreadableBy, { 'rate-limited': 1 });
  assert.ok(auditLines(stuck).includes('not read by reason\trate-limited\t1'));
});

test('a text that was removed from GitHub is named as not found, and keeps the repository out of the clean count', () => {
  const res = audit(cleanRepo(), flaky(leakyGh(), { 'reviews:2': { times: 99, stderr: 'gh: Not Found (HTTP 404)' } }), noWait);
  assert.equal(res.pass, false);
  assert.deepEqual(res.unreadableBy, { 'not-found': 1 });
  assert.match(res.unreadable[0].why, /pulls\/2\/reviews/);
  assert.ok(!JSON.stringify(res).includes(ADDR));
});

test('a picture and a release file that failed once are read on the next try', () => {
  let n = 0; const fetchBytes = () => (++n < 3 ? null : png(true));
  const res = audit(cleanRepo(), leakyGh(), { ...noWait, fetchBytes });
  assert.deepEqual(res.unreadable, []);
  assert.ok(whereOf(res).includes('image-metadata image:pull-request:3:body'));
  const inner = leakyGh(); let k = 0;
  const gh = Object.assign((a) => inner(a), { bytes: (a) => (++k < 2 ? { status: 1, stdout: null } : inner.bytes(a)) });
  const r2 = audit(cleanRepo(), gh, noWait);
  assert.deepEqual(r2.unreadable, []); assert.ok(whereOf(r2).includes('private-ip release:v1:asset:notes.txt'));
  // a picture that is gone stays named after its tries
  const gone = audit(cleanRepo(), leakyGh(), { ...noWait, fetchBytes: () => null });
  assert.deepEqual(gone.unreadableBy, { 'github-error': 1 }); assert.equal(gone.pass, false);
});

test('one text the scanner cannot read is named alone: the texts beside it are still read', () => {
  // a scanner that fails on any group holding the marker, and otherwise is gitleaks
  const dir = mk('fake-scanner-');
  const bin = path.join(dir, 'gitleaks');
  fs.writeFileSync(bin, `#!/bin/sh\nfor a in "$@"; do if [ "$prev" = "--source" ]; then src="$a"; fi; prev="$a"; done\nif grep -rq POISONED "$src" 2>/dev/null; then echo "boom" >&2; exit 2; fi\nexec "${GITLEAKS}" "$@"\n`, { mode: 0o755 });
  const gh = fakeGh({ lists: { issues: [[1, 'fine', `text ${ADDR}`, false], [2, 'POISONED', 'fine', false], [3, 'also fine', 'fine', false]] } });
  const res = audit(cleanRepo(), gh, { ...noWait, env: { ...process.env, SPILLPROOF_GITLEAKS: bin } });
  assert.ok(whereOf(res).includes('private-ip issue:1:body'), 'the text before it is read');
  assert.deepEqual(res.unreadable.map((u) => u.part), ['issues']);
  assert.equal(res.unreadable.length, 1); assert.match(res.unreadable[0].why, /^issue:2:title could not be scanned/);
  assert.deepEqual(res.unreadableBy, { 'scanner-failed': 1 }); assert.equal(res.pass, false);
  assert.ok(!JSON.stringify(res).includes('POISONED'));
});

test('a text too large to scan is named with its reason and keeps the repository out of the clean count', () => {
  const big = 'x'.repeat(1000);
  const res = audit(cleanRepo(), fakeGh({ lists: { 'issues/comments': [[10, big]] } }), { ...noWait, maxText: 500 });
  assert.equal(res.pass, false); assert.deepEqual(res.unreadableBy, { 'too-large': 1 });
  assert.match(res.unreadable[0].why, /^comment:10 is too large to read/);
});
