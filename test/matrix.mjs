// The planted-leak table: each kind of leak the push check names, put into each way git can carry it, and the look-alikes
// that must pass. Every value is put together while the test runs. A cell is caught only when
//   (1) the push with the plant is refused with the rule of that kind at the place of that way, and
//   (2) the same push with the plant swapped for a plain value passes.
// A cell git cannot carry (a ref name with a space, a file kind inside a line) is "cannot", with its reason.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { runPush as realPush } from '../src/push.mjs';
import { runPreCommit as realPre, runCommitMsg as realMsg } from '../src/precommit.mjs';
import { mk, sh, GIT_ENV, OK_ID } from './helpers.mjs';
import { AWS_ID, TOKEN, ipOf, homeOf } from './plants.mjs';

export const WORD = ['quillmoor', 'harbour'].join('');
const REPO_NAME = ['hidden-moss', 'tool'].join('-');
const TEAM = 'ZQX';
const PLAIN = 'plain-value';
const SQLITE = Buffer.concat([Buffer.from('SQLite format 3\0'), Buffer.alloc(64)]);

// kind -> { value, rule, opts, lookalikes }. `file` kinds are a whole file, not text.
export const KINDS = {
  'private-word': { value: WORD.toUpperCase(), rule: 'private-word', lookalikes: ['quill moor harbor'] },
  'aws-key': { value: AWS_ID, rule: 'aws-access-token', lookalikes: [['AKIA', 'IOSFODNN7EXAMPLE'].join('')] },
  'token': { value: TOKEN, rule: 'github-pat', lookalikes: [['ghp', '_', 'x'.repeat(8)].join('')] },
  'private-ip': { value: ipOf(10, 4, 7, 9), rule: 'private-ip', lookalikes: [ipOf(192, 0, 2, 14), ipOf(203, 0, 113, 5), 'M 10.5 20.25 30.125 40.5 50.75', 'width 1.2.3.4.5 version'] },
  'tailscale-ip': { value: ipOf(100, 101, 5, 6), rule: 'tailscale-ip', lookalikes: [ipOf(100, 20, 5, 6)] },
  'home-path': { value: homeOf('zedfake', 'work'), rule: 'private-path', lookalikes: [homeOf('you', 'work'), '/home/user/work', homeOf('<name>', 'work')] },
  'hostname': { value: ['db', 'railway', 'internal'].join('.'), rule: 'hostname', lookalikes: ['db.example.com', 'host.example'] },
  'personal-email': { value: ['zed.fake', 'gmail.com'].join('@'), rule: 'personal-email', lookalikes: [['you', 'gmail.com'].join('@'), ['noreply', 'gmail.com'].join('@')] },
  'phone': { value: ['+1 415', '555', '0001'].join(' '), rule: 'unknown-phone', lookalikes: ['+1 415 555 0100', '(415) 555-0123'] },
  'email': { value: ['pat', 'corp-mail.io'].join('@'), rule: 'unknown-email', lookalikes: [['pat', 'example.com'].join('@'), ['pat', 'mail.invalid'].join('@')] },
  'street': { value: ['742', 'Evergreen', 'Terrace'].join(' '), rule: 'unknown-address', lookalikes: ['see Terrace 742 and the street map'] },
  'ticket-id': { value: `${TEAM}-4242`, rule: 'ticket-id', opts: { ticketTeams: [TEAM] }, lookalikes: [`${TEAM}-12`, `X${TEAM}-4242`] },
  'owner-remark': { value: ['(owner, 2026-', '01-02)'].join(''), rule: 'owner-remark', lookalikes: ['(owner of the house)', 'dated 2026-01-02'] },
  'repo-name': { value: REPO_NAME, rule: 'private-repo-name', opts: { privateRepoNames: [REPO_NAME] }, lookalikes: [`${REPO_NAME}s-public`.replace('-public', 'x')] },
  'message-export': { file: 'chat.mbox', rule: 'message-export', content: 'x\n', lookalikes: [] },
  'private-notes': { file: 'MEMORY.md', rule: 'private-notes', content: 'x\n', lookalikes: [] },
  'database-file': { file: 'data.sqlite', rule: 'database-file', content: SQLITE, lookalikes: [] },
};
// the look-alike of the repo-name kind must differ from the name in a way the rule's word boundary allows to pass
KINDS['repo-name'].lookalikes = [`${REPO_NAME}x`];

// ---- a repository to push from ----
const write = (dir, rel, data) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), data); };
const add = (dir, msg, id = OK_ID) => { sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', '-m', msg], id); };
const head = (dir) => sh(dir, ['rev-parse', 'HEAD']).trim();
const listCmd = () => { const f = path.join(mk('mx-'), 'list'); fs.writeFileSync(f, `${WORD}\n`); return `cat ${f}`; };

function world() {
  const base = mk('mx-w-');
  const remote = path.join(base, 'remote.git'); sh(base, ['init', '-q', '--bare', '-b', 'main', remote]);
  const work = path.join(base, 'work'); fs.mkdirSync(work); sh(work, ['init', '-q', '-b', 'main']);
  write(work, 'README.md', '# project\n'); write(work, 'docs/level.md', 'level: low\n'); write(work, 'docs/old.md', 'old\n');
  add(work, 'first'); sh(work, ['push', '-q', remote, 'main']);
  return { work, remote };
}
const refOk = (name) => spawnSync('git', ['check-ref-format', '--branch', name], { encoding: 'utf8' }).status === 0 && !/^-/.test(name);
const nameOk = (n) => n.length > 0 && n.length < 200 && !n.includes('\0') && n.split('/').every((p) => p && p !== '.' && p !== '..');

// ---- archives, built here ----
const octal = (n, w) => n.toString(8).padStart(w - 1, '0') + '\0';
export function tarOf(entries) {
  const out = [];
  for (const [name, data] of entries) {
    const body = Buffer.from(data); const h = Buffer.alloc(512);
    h.write(name, 0, 'utf8'); h.write(octal(0o644, 8), 100); h.write(octal(0, 8), 108); h.write(octal(0, 8), 116); h.write(octal(body.length, 12), 124); h.write(octal(0, 12), 136);
    h.write('        ', 148); h.write('0', 156); h.write('ustar\0', 257); h.write('00', 263);
    let sum = 0; for (const b of h) sum += b; h.write(octal(sum, 7).slice(0, 6) + '\0 ', 148);
    out.push(h, body, Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  out.push(Buffer.alloc(1024));
  return Buffer.concat(out);
}
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zipOf(entries, deflate = true) {
  const locals = []; const central = []; let off = 0;
  for (const [name, data] of entries) {
    const raw = Buffer.from(data); const body = deflate ? zlib.deflateRawSync(raw) : raw; const nm = Buffer.from(name);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(deflate ? 8 : 0, 8); l.writeUInt32LE(crc32(raw), 14); l.writeUInt32LE(body.length, 18); l.writeUInt32LE(raw.length, 22); l.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(deflate ? 8 : 0, 10); c.writeUInt32LE(crc32(raw), 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    locals.push(l, nm, body); central.push(c, nm); off += 30 + nm.length + body.length;
  }
  const cd = Buffer.concat(central); const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, end]);
}
const chunk = (type, data) => { const t = Buffer.from(type, 'latin1'); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, c]); };
export function pngOf(text) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('tEXt', Buffer.from(`Comment\0${text}`, 'latin1')), chunk('IDAT', zlib.deflateSync(Buffer.from([0, 120, 120, 120]))), chunk('IEND', Buffer.alloc(0))]);
}

// ---- the ways ----
// Each way: build(world, v, kind) puts v where the way says and returns { refs: [[ref, sha]] } for a push; `place` tests a finding's file.
// A way returns null when git cannot carry the value there. `kinds` limits a way to text kinds ('text'), file kinds ('file') or both.
const tip = (w, ref = 'refs/heads/work') => ({ refs: [[ref, head(w.work)]] });
const textOf = (v) => (typeof v === 'string' ? v : 'x');
export const WAYS = {
  'new-line': { batch: true, place: /^history:[0-9a-f]{8}:docs\/level\.md$/, kinds: 'text', build: (w, v) => { fs.appendFileSync(path.join(w.work, 'docs/level.md'), `note: ${v}\n`); add(w.work, 'add a line'); return tip(w); }, commit: 'pre-commit' },
  'changed-line': { batch: true, place: /^history:[0-9a-f]{8}:docs\/level\.md$/, kinds: 'text', build: (w, v) => { write(w.work, 'docs/level.md', `level: ${v}\n`); add(w.work, 'change a line'); return tip(w); }, commit: 'pre-commit' },
  'new-file': { batch: true, place: /^history:[0-9a-f]{8}:/, kinds: 'both', build: (w, v, k) => { if (k.file) write(w.work, `docs/${v}`, k.content); else write(w.work, 'docs/new.md', `${v}\n`); add(w.work, 'add a file'); return tip(w); }, commit: 'pre-commit' },
  'file-name': { place: /^history:[0-9a-f]{8}:/, kinds: 'text', build: (w, v) => { const n = `docs/${v.replace(/^\//, '')}.md`; if (!nameOk(n)) return null; write(w.work, n, 'x\n'); add(w.work, 'add a file'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads added lines, not file names' },
  'branch-name': { place: /^branch:(\(name\)|refs\/heads\/)/, kinds: 'text', build: (w, v) => { const ref = `refs/heads/fix/${v}`; if (!refOk(`fix/${v}`)) return null; write(w.work, 'docs/b.md', 'b\n'); add(w.work, 'add b'); return tip(w, ref); }, commit: null, commitWhy: 'a branch name does not exist at commit time' },
  'tag-name': { place: /^branch:(\(name\)|refs\/tags\/)/, kinds: 'text', build: (w, v) => { const ref = `refs/tags/v/${v}`; if (!refOk(`v/${v}`)) return null; write(w.work, 'docs/b.md', 'b\n'); add(w.work, 'add b'); return tip(w, ref); }, commit: null, commitWhy: 'a tag name does not exist at commit time' },
  'tag-message': { batch: true, place: /^tag:[0-9a-f]{8}$/, kinds: 'text', build: (w, v) => { write(w.work, 'docs/b.md', 'b\n'); add(w.work, 'add b'); sh(w.work, ['tag', '-a', 'v1', '-m', `release ${v}`]); return { refs: [['refs/tags/v1', sh(w.work, ['rev-parse', 'refs/tags/v1']).trim()]] }; }, commit: null, commitWhy: 'a tag message does not exist at commit time' },
  'commit-message': { batch: true, place: /^commit:[0-9a-f]{8}$/, kinds: 'text', build: (w, v) => { write(w.work, 'docs/b.md', 'b\n'); add(w.work, `move ${v}`); return tip(w); }, commit: 'commit-msg' },
  'author-name': { place: /^commit:[0-9a-f]{8}:(author|committer)$/, kinds: 'text', identity: true, build: (w, v) => { write(w.work, 'docs/b.md', 'b\n'); add(w.work, 'add b', { name: v, email: OK_ID.email }); return tip(w); }, commit: null, commitWhy: 'the author is set by git after the commit-msg hook has run' },
  'author-email': { plain: 'plain@users.noreply.github.com', place: /^commit:[0-9a-f]{8}:(author|committer)$/, kinds: 'text', identity: true, build: (w, v) => { if (/[<>\s]/.test(v)) return null; write(w.work, 'docs/b.md', 'b\n'); add(w.work, 'add b', { name: OK_ID.name, email: v }); return tip(w); }, commit: null, commitWhy: 'the author is set by git after the commit-msg hook has run' },
  'committer-name': { place: /^commit:[0-9a-f]{8}:(author|committer)$/, kinds: 'text', identity: true, build: (w, v) => { write(w.work, 'docs/b.md', 'b\n'); sh(w.work, ['add', '-A', '-f']); sh(w.work, ['commit', '-q', '-m', 'add b'], OK_ID, { GIT_COMMITTER_NAME: v }); return tip(w); }, commit: null, commitWhy: 'the committer is set by git after the commit-msg hook has run' },
  'committer-email': { plain: 'plain@users.noreply.github.com', place: /^commit:[0-9a-f]{8}:(author|committer)$/, kinds: 'text', identity: true, build: (w, v) => { if (/[<>\s]/.test(v)) return null; write(w.work, 'docs/b.md', 'b\n'); sh(w.work, ['add', '-A', '-f']); sh(w.work, ['commit', '-q', '-m', 'add b'], OK_ID, { GIT_COMMITTER_EMAIL: v }); return tip(w); }, commit: null, commitWhy: 'the committer is set by git after the commit-msg hook has run' },
  'merge-added-line': { batch: true, place: /^history:[0-9a-f]{8}:docs\/merged\.md$/, kinds: 'text', build: (w, v) => mergeOf(w, v, false), commit: 'pre-commit' },
  'conflict-resolution': { batch: true, place: /^history:[0-9a-f]{8}:docs\/level\.md$/, kinds: 'text', build: (w, v) => mergeOf(w, v, true), commit: 'pre-commit' },
  'added-then-removed': { batch: true, place: /^history:[0-9a-f]{8}:docs\//, kinds: 'both', build: (w, v, k) => { const f = k.file ? `docs/${v}` : 'docs/gone.md'; write(w.work, f, k.file ? k.content : `${v}\n`); add(w.work, 'add'); sh(w.work, ['rm', '-q', '-f', f]); add(w.work, 'remove'); return tip(w); }, commit: 'pre-commit' },
  'renamed-file': { place: /^history:[0-9a-f]{8}:(\(file name\)|docs\/(?!old\.md))/, kinds: 'both', build: (w, v, k) => { if (k.file) { sh(w.work, ['mv', 'docs/old.md', `docs/${v}`]); write(w.work, `docs/${v}`, k.content); } else { const n = `docs/${v.replace(/^\//, '')}.md`; if (!nameOk(n)) return null; fs.mkdirSync(path.dirname(path.join(w.work, n)), { recursive: true }); sh(w.work, ['mv', 'docs/old.md', n]); } add(w.work, 'rename'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads added lines, not file names' },
  'renamed-file-edited': { batch: true, place: /^history:[0-9a-f]{8}:docs\/older\.md$/, kinds: 'text', build: (w, v) => { sh(w.work, ['mv', 'docs/old.md', 'docs/older.md']); fs.appendFileSync(path.join(w.work, 'docs/older.md'), `${v}\n`); add(w.work, 'rename and edit'); return tip(w); }, commit: 'pre-commit' },
  'picture-metadata': { batch: true, place: /^history:[0-9a-f]{8}:img\/pic\.png$/, kinds: 'text', build: (w, v) => { if (/[^\x20-\x7e\n]/.test(v)) return null; write(w.work, 'img/pic.png', pngOf(v)); add(w.work, 'add a picture'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads the lines a diff adds and a picture adds none' },
  'archive-zip': { batch: true, place: /^history:[0-9a-f]{8}:docs\/pack\.zip/, kinds: 'both', build: (w, v, k) => { write(w.work, 'docs/pack.zip', k.file ? zipOf([[`inner/${v}`, k.content]]) : zipOf([['inner/a.txt', `${v}\n`]])); add(w.work, 'add a zip'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads the lines a diff adds and an archive adds none' },
  'archive-tar-gz': { batch: true, place: /^history:[0-9a-f]{8}:docs\/pack\.tgz/, kinds: 'both', build: (w, v, k) => { write(w.work, 'docs/pack.tgz', zlib.gzipSync(k.file ? tarOf([[`inner/${v}`, k.content]]) : tarOf([['inner/a.txt', `${v}\n`]]))); add(w.work, 'add a tgz'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads the lines a diff adds and an archive adds none' },
  'archive-name': { place: /^history:[0-9a-f]{8}:(\(file name\)|docs\/pack\.zip)/, kinds: 'text', build: (w, v) => { if (/[^\x20-\x7e]/.test(v) || /[\\]/.test(v)) return null; write(w.work, 'docs/pack.zip', zipOf([[`inner/${v.replace(/^\//, '')}.txt`, 'x\n']], false)); add(w.work, 'add a zip'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads the lines a diff adds and an archive adds none' },
  'submodule-address': { place: /^history:[0-9a-f]{8}:\.gitmodules$/, kinds: 'text', build: (w, v) => { if (/[\n]/.test(v)) return null; write(w.work, '.gitmodules', `[submodule "lib"]\n\tpath = lib\n\turl = ${v}\n`); sh(w.work, ['update-index', '--add', '--cacheinfo', `160000,${head(w.work)},lib`]); add(w.work, 'add a submodule'); return tip(w); }, commit: 'pre-commit' },
  'symlink-target': { batch: true, place: /^history:[0-9a-f]{8}:docs\/link$/, kinds: 'text', build: (w, v) => { if (v.includes('\0')) return null; fs.symlinkSync(v, path.join(w.work, 'docs/link')); add(w.work, 'add a link'); return tip(w); }, commit: 'pre-commit' },
};

// a merge of two branches whose own lines are clean; the merge itself adds `v` (in a new file, or while settling a conflict)
function mergeOf(w, v, conflict) {
  sh(w.work, ['switch', '-q', '-c', 'side']);
  write(w.work, 'docs/side.md', 's\n'); if (conflict) write(w.work, 'docs/level.md', 'level: side\n'); add(w.work, 'side');
  sh(w.work, ['switch', '-q', 'main']);
  write(w.work, 'docs/main.md', 'm\n'); if (conflict) write(w.work, 'docs/level.md', 'level: main\n'); add(w.work, 'main');
  const r = spawnSync('git', ['merge', '--no-commit', '--no-ff', 'side'], { cwd: w.work, env: { ...GIT_ENV, GIT_AUTHOR_NAME: OK_ID.name, GIT_AUTHOR_EMAIL: OK_ID.email, GIT_COMMITTER_NAME: OK_ID.name, GIT_COMMITTER_EMAIL: OK_ID.email }, encoding: 'utf8' });
  if (conflict) { if (r.status === 0) throw new Error('no conflict'); write(w.work, 'docs/level.md', `level: ${v}\n`); } else write(w.work, 'docs/merged.md', `${v}\n`);
  add(w.work, 'merge side');
  return { refs: [['refs/heads/work', head(w.work)]], base: 'main' };
}

// ---- running a cell ----
export function pushWith(way, kind, value, { runPush = realPush, extra = {} } = {}) {
  const w = world(); const k = KINDS[kind]; const spec = WAYS[way];
  const planted = spec.build(w, value, k);
  if (!planted) return null;
  const lines = planted.refs.map(([ref, sha]) => `${ref} ${sha} ${ref} ${'0'.repeat(40)}\n`).join('');
  const strict = spec.identity ? {} : { allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email] };
  return runPush({ dir: w.work, lines, remote: 'origin', url: w.remote, opts: { findingsDir: mk('mx-f-'), privateListCommand: listCmd(), ...strict, ...(k.opts || {}), ...extra }, env: { ...GIT_ENV, PATH: process.env.PATH } });
}
const valueOf = (kind) => { const k = KINDS[kind]; return k.file ? k.file : k.value; };
const plainOf = (kind, way) => (KINDS[kind].file ? 'plain.txt' : WAYS[way].plain || PLAIN);
// The push without the plant does not depend on the kind, only on the way and on whether the kind is a file: one answer for each.
const cleanCache = new Map();

// -> { state: 'caught' | 'missed' | 'cannot', why }
function cellOne(way, kind, opts = {}) {
  const k = KINDS[kind]; const spec = WAYS[way];
  if (k.file && spec.kinds === 'text') return { state: 'cannot', why: 'a file kind needs a whole file' };
  if (!k.file && spec.kinds === 'file') return { state: 'cannot', why: 'a text kind is not a file' };
  const bad = pushWith(way, kind, valueOf(kind), opts);
  if (!bad) return { state: 'cannot', why: 'git cannot carry this value there' };
  const hit = bad.findings.some((f) => f.rule === k.rule && spec.place.test(f.file));
  const ckey = `${way}/${k.file ? 'file' : 'text'}/${opts.runPush ? 'other' : 'real'}/${JSON.stringify(k.opts || {})}`;
  if (!cleanCache.has(ckey)) cleanCache.set(ckey, pushWith(way, kind, plainOf(kind, way), opts));
  const good = cleanCache.get(ckey);
  const clean = good && good.pass && good.findings.length === 0 && good.faults.length === 0;
  if (!hit) return { state: 'missed', why: `no ${k.rule} at ${way}; saw ${[...new Set(bad.findings.map((f) => `${f.rule}@${f.file.replace(/[0-9a-f]{8}/g, 'sha')}`))].join(' ') || bad.faults.join()}` };
  if (!clean) return { state: 'missed', why: `the push without the plant did not pass: ${good ? good.findings.map((f) => f.rule + '@' + f.file).concat(good.faults).join(' ') : 'unbuilt'}` };
  return { state: 'caught' };
}

// The commit check, for the ways that exist at commit time: pre-commit reads the staged lines, commit-msg the message.
export function commitCell(way, kind, { pre = realPre, msg = realMsg } = {}) {
  const k = KINDS[kind]; const spec = WAYS[way];
  if (!spec.commit) return { state: 'cannot', why: spec.commitWhy };
  if (k.file && spec.kinds === 'text') return { state: 'cannot', why: 'a file kind needs a whole file' };
  if (!k.file && spec.kinds === 'file') return { state: 'cannot', why: 'a text kind is not a file' };
  if (k.file) return { state: 'cannot', why: 'the commit check reads lines; a file kind is read by name and bytes at push' };
  const env = { ...GIT_ENV, PATH: process.env.PATH };
  const opts = { privateListCommand: listCmd(), ...(k.opts || {}) };
  return staged(way, kind, { pre, msg, env, opts });
}

const TEXT_KINDS = () => KIND_NAMES.filter((k) => !KINDS[k].file);
const stagedCache = new Map();
function staged(way, kind, { pre, msg, env, opts: own }) {
  const k = KINDS[kind]; const spec = WAYS[way];
  // A way that carries lines takes all the text kinds in one commit; a way with one value takes one commit for each kind.
  const kinds = spec.batch ? TEXT_KINDS() : [kind];
  const value = kinds.map((n) => KINDS[n].value).join('\n');
  const opts = spec.batch ? { privateListCommand: own.privateListCommand, ...Object.assign({}, ...kinds.map((n) => KINDS[n].opts || {})) } : own;
  const key = `${way}/${spec.batch ? 'all' : kind}/${pre === realPre && msg === realMsg ? 'real' : 'other'}`;
  const one = (v) => {
    const w = world();
    if (spec.commit === 'commit-msg') { const f = path.join(mk('mx-m-'), 'MSG'); return msg({ dir: w.work, file: f, opts, env, read: () => `move ${v}\n` }); }
    if (way === 'merge-added-line' || way === 'conflict-resolution') {
      sh(w.work, ['switch', '-q', '-c', 'side']); write(w.work, 'docs/side.md', 's\n'); if (way === 'conflict-resolution') write(w.work, 'docs/level.md', 'level: side\n'); add(w.work, 'side');
      sh(w.work, ['switch', '-q', 'main']); write(w.work, 'docs/main.md', 'm\n'); if (way === 'conflict-resolution') write(w.work, 'docs/level.md', 'level: main\n'); add(w.work, 'main');
      spawnSync('git', ['merge', '--no-commit', '--no-ff', 'side'], { cwd: w.work, env: { ...GIT_ENV, GIT_AUTHOR_NAME: OK_ID.name, GIT_AUTHOR_EMAIL: OK_ID.email, GIT_COMMITTER_NAME: OK_ID.name, GIT_COMMITTER_EMAIL: OK_ID.email }, encoding: 'utf8' });
      if (way === 'conflict-resolution') write(w.work, 'docs/level.md', `level: ${v}\n`); else write(w.work, 'docs/merged.md', `${v}\n`);
      sh(w.work, ['add', '-A', '-f']);
      return pre({ dir: w.work, opts, env });
    }
    stageOnly(way, w, v);
    return pre({ dir: w.work, opts, env });
  };
  if (key.endsWith('/other')) stagedCache.delete(key);
  if (!stagedCache.has(key)) stagedCache.set(key, { bad: one(value), good: one(PLAIN) });
  const { bad, good } = stagedCache.get(key);
  const names = (bad.findings || []).map((f) => f.rule);
  const hit = way === 'commit-message' ? (bad.findings || []).some((f) => f.rule === k.rule && f.file === 'commit-message') : (bad.findings || []).some((f) => f.rule === k.rule && /^staged:/.test(f.file) && f.line > 0);
  if (bad.code !== 1 || !hit) return { state: 'missed', why: `commit check saw ${names.join(' ') || 'nothing'}` };
  if (good.code !== 0 || (good.findings || []).length) return { state: 'missed', why: 'the plain commit did not pass' };
  return { state: 'caught' };
}

function stageOnly(way, w, v) {
  const d = w.work;
  const stage = () => sh(d, ['add', '-A', '-f']);
  switch (way) {
    case 'new-line': fs.appendFileSync(path.join(d, 'docs/level.md'), `note: ${v}\n`); break;
    case 'changed-line': write(d, 'docs/level.md', `level: ${v}\n`); break;
    case 'new-file': write(d, 'docs/new.md', `${v}\n`); break;
    case 'added-then-removed': write(d, 'docs/gone.md', `${v}\n`); break;
    case 'renamed-file-edited': sh(d, ['mv', 'docs/old.md', 'docs/older.md']); fs.appendFileSync(path.join(d, 'docs/older.md'), `${v}\n`); break;
    case 'submodule-address': write(d, '.gitmodules', `[submodule "lib"]\n\tpath = lib\n\turl = ${v}\n`); sh(d, ['update-index', '--add', '--cacheinfo', `160000,${head(d)},lib`]); break;
    case 'symlink-target': fs.symlinkSync(v, path.join(d, 'docs/link')); break;
    default: throw new Error(`no staged form for ${way}`);
  }
  stage();
}

export const PUSH_WAYS = Object.keys(WAYS);
export const KIND_NAMES = Object.keys(KINDS);

// the table: one row for each kind, one column for each way
export function table(results, only) {
  const ways = only || PUSH_WAYS; const lines = [['kind', ...ways].join(' | ')];
  for (const kind of KIND_NAMES) lines.push([kind, ...ways.map((w) => results[`${w}/${kind}`]?.state ?? '-')].join(' | '));
  return lines.join('\n');
}

// The results of one way for some kinds: { kind: { state, why } }. A way that carries lines takes all its text kinds in one push
// (one line each); a way that carries one value (a name, a ref, an address) takes one push for each kind.
export function cells(way, kinds = KIND_NAMES, opts = {}) {
  const spec = WAYS[way]; const out = {}; const together = [];
  for (const kind of kinds) {
    if (spec.batch && !KINDS[kind].file) together.push(kind); else out[kind] = cellOne(way, kind, opts);
  }
  if (together.length) {
    const value = together.map((k) => KINDS[k].value).join('\n');
    const merged = Object.assign({}, ...together.map((k) => KINDS[k].opts || {}));
    const bad = pushWithOpts(way, value, merged, opts);
    const good = pushWithOpts(way, PLAIN, merged, opts);
    const clean = good && good.pass && !good.findings.length && !good.faults.length;
    for (const kind of together) {
      const hit = bad && bad.findings.some((f) => f.rule === KINDS[kind].rule && spec.place.test(f.file));
      out[kind] = !hit ? { state: 'missed', why: `no ${KINDS[kind].rule} at ${way}; saw ${[...new Set((bad?.findings || []).map((f) => `${f.rule}@${f.file.replace(/[0-9a-f]{8}/g, 'sha')}`))].join(' ')}` }
        : !clean ? { state: 'missed', why: 'the push without the plant did not pass' } : { state: 'caught' };
    }
  }
  return out;
}
export const cell = (way, kind, opts = {}) => cells(way, [kind], opts)[kind];
function pushWithOpts(way, value, kopts, { runPush = realPush, extra = {} } = {}) {
  const w = world(); const planted = WAYS[way].build(w, value, {});
  if (!planted) return null;
  const lines = planted.refs.map(([ref, sha]) => `${ref} ${sha} ${ref} ${'0'.repeat(40)}\n`).join('');
  return runPush({ dir: w.work, lines, remote: 'origin', url: w.remote, opts: { findingsDir: mk('mx-f-'), privateListCommand: listCmd(), allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email], ...kopts, ...extra }, env: { ...GIT_ENV, PATH: process.env.PATH } });
}

// The ways in groups of about equal cost: each group is one test file, so the files run side by side.
export const GROUPS = [
  ['file-name', 'branch-name', 'tag-name', 'new-line', 'changed-line'],
  ['author-name', 'author-email', 'committer-name', 'tag-message', 'commit-message'],
  ['committer-email', 'renamed-file', 'archive-name', 'merge-added-line'],
  ['submodule-address', 'new-file', 'conflict-resolution', 'added-then-removed', 'renamed-file-edited', 'picture-metadata', 'archive-zip', 'archive-tar-gz', 'symlink-target'],
];
