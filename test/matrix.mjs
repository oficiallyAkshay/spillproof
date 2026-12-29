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
import { readPacks } from '../src/packs.mjs';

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

// ---- the kinds of the rule files: each built while the test runs, from pieces that no rule matches ----
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const URLSAFE = `${ALNUM}_-`;
const HEX = '0123456789abcdef';
const fill = (alpha, n, seed) => Array.from({ length: n }, (_, i) => alpha[(i * 7 + i * i * 3 + seed * 11) % alpha.length]).join('');
const uuidOf = (seed) => [8, 4, 4, 4, 12].map((n, i) => fill(HEX, n, seed + i)).join('-');
const words = ['orbit', 'lemon', 'fabric', 'garden', 'window', 'pencil', 'meadow', 'ticket', 'marble', 'copper', 'velvet', 'anchor'].join(' ');
const num64 = Array.from({ length: 64 }, (_, i) => (i * 37 + 5) % 256).join(',');
const zero64 = Array.from({ length: 64 }, () => 0).join(', ');
const NL = '\n'; // a rule that reads a whole line is planted on a line of its own
const ARCHIVE = 'a path rule judges a file of the tree; a file inside an archive is read as text, so its path is not judged';
const ARCHIVES = { 'archive-zip': ARCHIVE, 'archive-tar-gz': ARCHIVE };
const GITNAME = 'git strips quotes and angle brackets from the ends of a person name, so the leak never reaches the commit';
const GITNAMES = { 'author-name': GITNAME, 'committer-name': GITNAME };
const LINE = 'the rule reads a whole line that starts with the leak, so it has no place in a name or a ref';
Object.assign(KINDS, {
  'discord-webhook': { value: ['https://discord', 'com/api/webhooks/'].join('.') + ['123456789012345678', fill(URLSAFE, 62, 1)].join('/'), rule: 'discord-webhook', lookalikes: ['https://discord.com/developers/docs', 'discord.com/api/webhooks/123456789012345678/short'] },
  'supabase-secret-key': { value: ['sb_secret', fill(URLSAFE, 26, 2)].join('_'), rule: 'supabase-secret-key', lookalikes: ['sb_secret_short', ['sb_publishable', fill(URLSAFE, 26, 2)].join('_')] },
  'database-url-password': { value: ['postgres', `://appuser:${fill(ALNUM, 14, 3)}@cluster7.dbfleet.io/app`].join(''), rule: 'database-url-password', lookalikes: ['postgres://user:password@localhost/app', 'postgres://localhost:5432/app'] },
  'dotenv-secret': { value: `${NL}SERVICE_API_KEY=${fill(ALNUM, 24, 4)}`, rule: 'dotenv-secret', lookalikes: ['SERVICE_API_KEY=your-key-here-please', 'SERVICE_API_KEY=short'], cannot: { 'file-name': LINE, 'branch-name': LINE, 'tag-name': LINE, 'author-name': LINE, 'author-email': LINE, 'committer-name': LINE, 'committer-email': LINE, 'archive-name': LINE, 'submodule-address': LINE, 'symlink-target': LINE, 'picture-metadata': LINE } },
  'crypto-seed-phrase': { value: `mnemonic = "${words}"`, rule: 'crypto-seed-phrase', lookalikes: ['mnemonic = "one two three"'] },
  'crypto-private-key': { value: `WALLET_PRIVATE_KEY=0x${fill(HEX, 64, 5)}`, rule: 'crypto-private-key', lookalikes: ['WALLET_PRIVATE_KEY=0x1234'] },
  'bitcoin-wif': { value: `wif = "K${fill(B58, 51, 6)}"`, rule: 'bitcoin-wif', lookalikes: ['wif = "K-short"'] },
  'solana-keypair': { value: `[${num64}]`, rule: 'solana-keypair', lookalikes: [`[${zero64}]`, '[1, 2, 3, 4]'] },
  'crypto-keystore': { value: `"ciphertext": "${fill(HEX, 64, 7)}"`, rule: 'crypto-keystore', cannot: GITNAMES, lookalikes: ['"ciphertext": "abcd"'] },
  'ipv6-private': { value: ['fd12:', '3456:789a:0:1'].join(''), rule: 'ipv6-private', lookalikes: ['2001:db8::1', 'fe80::1'] },
  'tailscale-key': { value: ['tskey-auth-', fill(ALNUM, 10, 8), '-', fill(ALNUM, 26, 9)].join(''), rule: 'tailscale-key', lookalikes: ['tskey-auth-xxxx'] },
  'wireguard-private-key': { value: `PrivateKey = ${fill(B64, 43, 10)}=`, rule: 'wireguard-private-key', lookalikes: ['PrivateKey = <your key here>'] },
  'tunnel-token': { value: `ngrok authtoken = ${fill(ALNUM, 40, 11)}`, rule: 'tunnel-token', lookalikes: ['ngrok authtoken = <token>'] },
  'tunnel-link': { value: ['quiet-otter-17', 'ngrok-free', 'app'].join('.'), rule: 'tunnel-link', lookalikes: ['https://ngrok.com/docs'] },
  'tailscale-host': { value: ['mini-fleet', 'tailnet-9x', 'ts', 'net'].join('.'), rule: 'tailscale-host', lookalikes: ['tailscale.com/kb'] },
  'railway-token': { value: `RAILWAY_TOKEN=${uuidOf(12)}`, rule: 'railway-token', lookalikes: ['RAILWAY_TOKEN=${RAILWAY_TOKEN}'] },
  'vercel-token': { value: `VERCEL_TOKEN=${fill(ALNUM, 24, 13)}`, rule: 'vercel-token', lookalikes: ['VERCEL_TOKEN=short'] },
  'supabase-service-role': { value: `SERVICE_ROLE_KEY=eyJ${fill(URLSAFE, 20, 14)}.${fill(URLSAFE, 20, 15)}.${fill(URLSAFE, 20, 16)}`, rule: 'supabase-service-role', lookalikes: ['SERVICE_ROLE_KEY=<jwt>'] },
  'service-account-key': { value: `"private_key_id": "${fill(HEX, 40, 17)}"`, rule: 'service-account-key', cannot: GITNAMES, lookalikes: ['"private_key_id": "abc"'] },
  'cloud-account-id': { value: ['arn:aws', 'iam::482916037514:role/deploy'].join(':'), rule: 'cloud-account-id', lookalikes: [['arn:aws', 'iam::123456789012:role/deploy'].join(':')] },
  'deployed-address': { value: ['quiet-otter-17', 'up', 'railway', 'app'].join('.'), rule: 'deployed-address', lookalikes: [['your-app', 'up', 'railway', 'app'].join('.')] },
  'private-link': { value: ['docs.google', 'com/document/d/'].join('.') + fill(URLSAFE, 36, 18), rule: 'private-link', lookalikes: ['docs.google.com/document/d/short'] },
  'agent-session-path': { value: ['.claude/projects/-Users', 'zedfake', 'work'].join('-'), rule: 'agent-session-path', lookalikes: ['.claude/projects/-Users-you-work'] },
  'agent-prompt-tag': { value: ['<system', 'reminder>'].join('-'), rule: 'agent-prompt-tag', cannot: GITNAMES, lookalikes: ['a system reminder in prose'] },
  'agent-reply-text': { value: ['as an AI', 'language model'].join(' '), rule: 'agent-reply-text', lookalikes: ['a model of the AI field'] },
  'us-ssn': { value: ['472', '18', '5930'].join('-'), rule: 'us-ssn', lookalikes: [['123', '45', '6789'].join('-'), ['000', '12', '3456'].join('-')] },
  'payment-card': { value: ['4916', '3387', '2051', '6642'].join(' '), rule: 'payment-card', lookalikes: [['4242', '4242', '4242', '4242'].join(' ')] },
  'linkedin-profile': { value: ['linkedin', 'com/in/zedfake-person'].join('.'), rule: 'linkedin-profile', lookalikes: ['linkedin.com/in/you'] },
  'kube-client-key': { value: `client-key-data: ${fill(B64, 48, 19)}`, rule: 'kube-client-key', lookalikes: ['client-key-data: short'] },
  'docker-login': { value: `{"auths": {"registry.example": {"auth": "${fill(B64, 24, 20)}"}}}`, rule: 'docker-login', lookalikes: ['{"auths": {"registry.example": {}}}'] },
  'terraform-state': { value: ['"terraform_', 'version": "1.5.7"'].join(''), rule: 'terraform-state', cannot: GITNAMES, lookalikes: ['"terraform_version": "latest"'] },
  'browser-capture': { value: ['{"log": {"version": "1.2", ', '"creator": {}}}'].join(''), rule: 'browser-capture', lookalikes: ['{"log": {"version": "2.0"}}'] },
  'database-dump': { value: `${NL}-- PostgreSQL database dump`, rule: 'database-dump', lookalikes: ['-- a dump of the notes'], cannot: { 'file-name': LINE, 'branch-name': LINE, 'tag-name': LINE, 'author-name': LINE, 'author-email': LINE, 'committer-name': LINE, 'committer-email': LINE, 'archive-name': LINE, 'submodule-address': LINE, 'symlink-target': LINE, 'picture-metadata': LINE } },
  // a rule that reads a path, or a name in a code file, is a file kind
  'agent-local-file': { file: '.claude/settings.local.json', rule: 'agent-local-file', content: '{}\n', cannot: ARCHIVES, lookalikes: [{ file: 'settings.json', content: '{}\n' }] },
  'hostname-in-code': { file: 'probe.mjs', rule: 'hostname-in-code', content: `export const host = '${['db', 'railway', 'internal'].join('.')}';\n`, cannot: ARCHIVES, lookalikes: [{ file: 'probe.mjs', content: "export const host = 'db.example.com';\n" }] },
  'disallowed-file': { file: 'notes.weird', rule: 'disallowed-file', content: 'x\n', onlyWays: [], onlyWhy: 'the push check reads text, names and who made a commit; the list of allowed files is judged by the gate and the scan on a tree, not on a push', lookalikes: [{ file: 'notes.md', content: 'x\n' }] },
  'disallowed-dir': { file: 'clients/notes.md', rule: 'disallowed-dir', content: 'x\n', onlyWays: [], onlyWhy: 'the push check reads text, names and who made a commit; the list of allowed files is judged by the gate and the scan on a tree, not on a push', lookalikes: [{ file: 'guides/notes.md', content: 'x\n' }] },
  // the author check reads who made a commit or a tag: only the ways that set a person carry it
  'identity': { value: 'quenby-fakeson', rule: 'identity', lookalikes: [OK_ID.name], opts: { allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email] }, placeOf: /^(commit|tag):[0-9a-f]{8}$/, plainOf: (way) => (/email/.test(way) ? OK_ID.email : OK_ID.name), onlyWays: ['author-name', 'author-email', 'committer-name', 'committer-email'], onlyWhy: 'the identity check reads who made a commit or a tag, not a line or a name' },
  // a Co-authored-by line names a person in a commit message: only the commit message carries it, and only the push check reads it
  'identity-trailer': { value: `${NL}Co-authored-by: quenby-fakeson <quenby@mail.invalid>`, rule: 'identity-trailer', lookalikes: [`${NL}Co-authored-by: ${OK_ID.name} <${OK_ID.email}>`], noCommit: 'the commit-msg check reads the message for leaks; who a co-author is, is judged at push', onlyWays: ['commit-message'], onlyWhy: 'a Co-authored-by line lives only in a commit message' },
});

// the look-alike of the repo-name kind must differ from the name in a way the rule's word boundary allows to pass
KINDS['repo-name'].lookalikes = [`${REPO_NAME}x`];

// ---- a repository to push from ----
const write = (dir, rel, data) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), data); };
const add = (dir, msg, id = OK_ID) => { sh(dir, ['add', '-A', '-f']); sh(dir, ['commit', '-q', '-m', msg], id); };
const head = (dir) => sh(dir, ['rev-parse', 'HEAD']).trim();
const listCmd = () => { const f = path.join(mk('mx-'), 'list'); fs.writeFileSync(f, `${WORD}\n`); return `cat ${f}`; };

// Built once in a process, then copied: each world is its own folder with its own remote. It is also the home folder of its push, so a
// commit that passed in one world is still read in another.
let firstWorld;
function world() {
  if (!firstWorld) {
    firstWorld = mk('mx-t-');
    const remote = path.join(firstWorld, 'remote.git'); sh(firstWorld, ['init', '-q', '--bare', '--template=', '-b', 'main', remote]);
    const work = path.join(firstWorld, 'work'); fs.mkdirSync(work); sh(work, ['init', '-q', '--template=', '-b', 'main']);
    write(work, 'README.md', '# project\n'); write(work, 'docs/level.md', 'level: low\n'); write(work, 'docs/old.md', 'old\n');
    add(work, 'first'); sh(work, ['push', '-q', remote, 'main']);
  }
  const base = mk('mx-w-'); fs.cpSync(firstWorld, base, { recursive: true });
  return { work: path.join(base, 'work'), remote: path.join(base, 'remote.git') };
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
  'renamed-file': { place: /^history:[0-9a-f]{8}:(\(file name\)|docs\/(?!old\.md|old\/\d+\.md))/, kinds: 'both', build: (w, v, k) => { if (k.file) { fs.mkdirSync(path.dirname(path.join(w.work, 'docs', v)), { recursive: true }); sh(w.work, ['mv', 'docs/old.md', `docs/${v}`]); write(w.work, `docs/${v}`, k.content); } else { const n = `docs/${v.replace(/^\//, '')}.md`; if (!nameOk(n)) return null; fs.mkdirSync(path.dirname(path.join(w.work, n)), { recursive: true }); sh(w.work, ['mv', 'docs/old.md', n]); } add(w.work, 'rename'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads added lines, not file names' },
  'renamed-file-edited': { batch: true, place: /^history:[0-9a-f]{8}:docs\/older\.md$/, kinds: 'text', build: (w, v) => { sh(w.work, ['mv', 'docs/old.md', 'docs/older.md']); fs.appendFileSync(path.join(w.work, 'docs/older.md'), `${v}\n`); add(w.work, 'rename and edit'); return tip(w); }, commit: 'pre-commit' },
  'picture-metadata': { batch: true, place: /^history:[0-9a-f]{8}:img\/pic\.png$/, kinds: 'text', build: (w, v) => { if (/[^\x20-\x7e\n]/.test(v)) return null; write(w.work, 'img/pic.png', pngOf(v)); add(w.work, 'add a picture'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads the lines a diff adds and a picture adds none' },
  'archive-zip': { batch: true, place: /^history:[0-9a-f]{8}:docs\/pack\.zip/, kinds: 'both', build: (w, v, k) => { write(w.work, 'docs/pack.zip', k.file ? zipOf([[`inner/${v}`, k.content]]) : zipOf([['inner/a.txt', `${v}\n`]])); add(w.work, 'add a zip'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads the lines a diff adds and an archive adds none' },
  'archive-tar-gz': { batch: true, place: /^history:[0-9a-f]{8}:docs\/pack\.tgz/, kinds: 'both', build: (w, v, k) => { write(w.work, 'docs/pack.tgz', zlib.gzipSync(k.file ? tarOf([[`inner/${v}`, k.content]]) : tarOf([['inner/a.txt', `${v}\n`]]))); add(w.work, 'add a tgz'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads the lines a diff adds and an archive adds none' },
  'archive-name': { place: /^history:[0-9a-f]{8}:(\(file name\)|docs\/pack\.zip)/, kinds: 'text', build: (w, v) => { if (/[^\x20-\x7e]/.test(v) || /[\\]/.test(v)) return null; write(w.work, 'docs/pack.zip', zipOf([[`inner/${v.replace(/^\//, '')}.txt`, 'x\n']], false)); add(w.work, 'add a zip'); return tip(w); }, commit: null, commitWhy: 'the pre-commit check reads the lines a diff adds and an archive adds none' },
  'submodule-address': { place: /^history:[0-9a-f]{8}:\.gitmodules$/, kinds: 'text', build: (w, v) => { if (/[\n]/.test(v)) return null; write(w.work, '.gitmodules', `[submodule "lib"]\n\tpath = lib\n\turl = ${v}\n`); sh(w.work, ['update-index', '--add', '--cacheinfo', `160000,${head(w.work)},lib`]); add(w.work, 'add a submodule'); return tip(w); }, commit: 'pre-commit' },
  'symlink-target': { batch: true, place: /^history:[0-9a-f]{8}:docs\/link\d*$/, kinds: 'text', build: (w, v) => { if (v.includes('\0')) return null; linksOf(w.work, v); add(w.work, 'add a link'); return tip(w); }, commit: 'pre-commit' },
};

// A way that holds one value in one place takes many values in one push: a file, a ref, an entry or a commit for each value.
// `can` says whether git can carry a value there (the same test the way's own build makes); `many` builds the push.
const refsOf = (prefix) => (w, vs) => { write(w.work, 'docs/b.md', 'b\n'); add(w.work, 'add b'); const sha = head(w.work); return { refs: vs.map((v) => [`${prefix}${v}`, sha]) }; };
const peopleOf = (idOf, envOf) => (w, vs) => { vs.forEach((v, i) => { write(w.work, 'docs/level.md', `level: ${i}\n`); sh(w.work, ['commit', '-q', '-a', '-m', 'set the level'], idOf(v), envOf(v)); }); return tip(w); };
const mailOk = (v) => !/[<>\s]/.test(v);
const nameIn = (v) => `docs/${v.replace(/^\//, '')}.md`;
const MANY = {
  'file-name': { can: (v) => nameOk(nameIn(v)), many: (w, vs) => { for (const v of vs) write(w.work, nameIn(v), 'x\n'); add(w.work, 'add files'); return tip(w); } },
  'branch-name': { can: (v) => refOk(`fix/${v}`), many: refsOf('refs/heads/fix/') },
  'tag-name': { can: (v) => refOk(`v/${v}`), many: refsOf('refs/tags/v/') },
  'author-name': { can: () => true, many: peopleOf((v) => ({ name: v, email: OK_ID.email }), () => ({})) },
  'author-email': { can: mailOk, many: peopleOf((v) => ({ name: OK_ID.name, email: v }), () => ({})) },
  'committer-name': { can: () => true, many: peopleOf(() => OK_ID, (v) => ({ GIT_COMMITTER_NAME: v })) },
  'committer-email': { can: mailOk, many: peopleOf(() => OK_ID, (v) => ({ GIT_COMMITTER_EMAIL: v })) },
  'renamed-file': { can: (v) => nameOk(nameIn(v)), many: (w, vs) => {
    // one old file for each value, all on the remote already, each with its own text so git pairs it with its new name
    vs.forEach((v, i) => write(w.work, `docs/old/${i}.md`, `old text number ${i}\n`)); add(w.work, 'old files'); sh(w.work, ['push', '-q', w.remote, 'main']);
    vs.forEach((v, i) => { const to = path.join(w.work, nameIn(v)); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(path.join(w.work, `docs/old/${i}.md`), to); });
    add(w.work, 'rename'); return tip(w);
  } },
  'archive-name': { can: (v) => !/[^\x20-\x7e]/.test(v) && !/[\\]/.test(v), many: (w, vs) => { write(w.work, 'docs/pack.zip', zipOf(vs.map((v) => [`inner/${v.replace(/^\//, '')}.txt`, 'x\n']), false)); add(w.work, 'add a zip'); return tip(w); } },
  'submodule-address': { can: (v) => !/\n/.test(v), many: (w, vs) => { submodules(w.work, vs); add(w.work, 'add submodules'); return tip(w); } },
  // only for the look-alikes: the table plants these two in one link target and one picture field
  'symlink-target': { can: (v) => !v.includes('\0'), many: (w, vs) => { vs.forEach((v, i) => fs.symlinkSync(v, path.join(w.work, `docs/link${i}`))); add(w.work, 'add links'); return tip(w); } },
  'picture-metadata': { can: (v) => !/[^\x20-\x7e\n]/.test(v), many: (w, vs) => { vs.forEach((v, i) => write(w.work, `img/pic${i}.png`, pngOf(v))); add(w.work, 'add pictures'); return tip(w); } },
};
// A link target holds at most 1023 bytes on a Mac, so lines go over several links of at most 1000 bytes each: docs/link, docs/link1, ...
function linksOf(dir, v) {
  const groups = [];
  for (const line of v.split('\n')) {
    const last = groups.length - 1;
    if (last >= 0 && Buffer.byteLength(`${groups[last]}\n${line}`) <= 1000) groups[last] += `\n${line}`; else groups.push(line);
  }
  groups.forEach((g, i) => fs.symlinkSync(g, path.join(dir, `docs/link${i || ''}`)));
}
function submodules(dir, vs) {
  const at = head(dir);
  write(dir, '.gitmodules', vs.map((v, i) => `[submodule "lib${i}"]\n\tpath = lib${i}\n\turl = ${v}\n`).join(''));
  for (const i of vs.keys()) sh(dir, ['update-index', '--add', '--cacheinfo', `160000,${at},lib${i}`]);
}
export const canCarry = (way, v) => MANY[way].can(v);
export const pushMany = (way, values, kopts, opts) => pushWithOpts({ build: (w) => MANY[way].many(w, values) }, null, kopts, opts);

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
// A rule tagged "sure" stops the push (its finding is in `findings`); any other rule warns and the push passes (its finding is in `warnings`).
const warns = (rule) => readPacks().rules.get(rule)?.sure === false;
const seenAt = (res, rule, place) => ((warns(rule) ? res?.warnings : res?.findings) || []).some((f) => f.rule === rule && place.test(f.file));
const sawOf = (res) => [...new Set([...(res?.findings || []), ...(res?.warnings || [])].map((f) => `${f.rule}@${f.file.replace(/[0-9a-f]{8}/g, 'sha')}`))].join(' ');
const cleanRun = (res) => res && res.pass && res.findings.length === 0 && (res.warnings || []).length === 0 && res.faults.length === 0;
export function pushWith(way, kind, value, { runPush = realPush, extra = {} } = {}) {
  const w = world(); const k = typeof value === 'object' ? { ...KINDS[kind], ...value } : KINDS[kind]; const spec = WAYS[way];
  if (typeof value === 'object') value = value.file;
  const planted = spec.build(w, value, k);
  if (!planted) return null;
  const lines = planted.refs.map(([ref, sha]) => `${ref} ${sha} ${ref} ${'0'.repeat(40)}\n`).join('');
  const strict = spec.identity ? {} : { allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email] };
  return runPush({ dir: w.work, lines, remote: 'origin', url: w.remote, opts: { findingsDir: mk('mx-f-'), privateListCommand: listCmd(), ...strict, ...(k.opts || {}), ...extra }, env: { ...GIT_ENV, PATH: process.env.PATH, HOME: path.dirname(w.work) } });
}
const valueOf = (kind) => { const k = KINDS[kind]; return k.file ? k.file : k.value; };
const plainOf = (kind, way) => (KINDS[kind].file ? 'plain.txt' : KINDS[kind].plainOf ? KINDS[kind].plainOf(way) : WAYS[way].plain || PLAIN);
// a kind that only some ways can carry says why the others cannot
const limitOf = (k, way) => (k.onlyWays && !k.onlyWays.includes(way) ? k.onlyWhy : k.cannot?.[way] || null);
// The push without the plant does not depend on the kind, only on the way and on whether the kind is a file: one answer for each.
const cleanCache = new Map();

// -> { state: 'caught' | 'missed' | 'cannot', why }
function cellOne(way, kind, opts = {}) {
  const k = KINDS[kind]; const spec = WAYS[way];
  if (k.file && spec.kinds === 'text') return { state: 'cannot', why: 'a file kind needs a whole file' };
  if (!k.file && spec.kinds === 'file') return { state: 'cannot', why: 'a text kind is not a file' };
  const lim = limitOf(k, way); if (lim) return { state: 'cannot', why: lim };
  const bad = pushWith(way, kind, valueOf(kind), opts);
  if (!bad) return { state: 'cannot', why: 'git cannot carry this value there' };
  const hit = seenAt(bad, k.rule, k.placeOf || spec.place) && (warns(k.rule) || !bad.pass);
  const ckey = `${way}/${k.file ? 'file' : 'text'}/${opts.runPush ? 'other' : 'real'}/${JSON.stringify(k.opts || {})}/${k.plainOf ? kind : ''}`;
  if (!cleanCache.has(ckey)) cleanCache.set(ckey, pushWith(way, kind, plainOf(kind, way), opts));
  const good = cleanCache.get(ckey);
  const clean = cleanRun(good);
  if (!hit) return { state: 'missed', why: `no ${k.rule} at ${way}; saw ${sawOf(bad) || bad.faults.join()}` };
  if (!clean) return { state: 'missed', why: `the push without the plant did not pass: ${good ? good.findings.map((f) => f.rule + '@' + f.file).concat(good.faults).join(' ') : 'unbuilt'}` };
  return { state: 'caught' };
}

// The commit check, for the ways that exist at commit time: pre-commit reads the staged lines, commit-msg the message.
export function commitCell(way, kind, { pre = realPre, msg = realMsg } = {}) {
  const k = KINDS[kind]; const spec = WAYS[way];
  if (!spec.commit) return { state: 'cannot', why: spec.commitWhy };
  if (k.file && spec.kinds === 'text') return { state: 'cannot', why: 'a file kind needs a whole file' };
  if (!k.file && spec.kinds === 'file') return { state: 'cannot', why: 'a text kind is not a file' };
  const lim = limitOf(k, way); if (lim) return { state: 'cannot', why: lim };
  if (k.noCommit) return { state: 'cannot', why: k.noCommit };
  if (k.file) return { state: 'cannot', why: 'the commit check reads lines; a file kind is read by name and bytes at push' };
  const env = { ...GIT_ENV, PATH: process.env.PATH };
  const opts = { privateListCommand: listCmd(), ...(k.opts || {}) };
  return staged(way, kind, { pre, msg, env, opts });
}

const TEXT_KINDS = (way) => KIND_NAMES.filter((k) => !KINDS[k].file && !KINDS[k].noCommit && !limitOf(KINDS[k], way));
const stagedCache = new Map();
function staged(way, kind, { pre, msg, env, opts: own }) {
  const k = KINDS[kind]; const spec = WAYS[way];
  // A way that carries lines takes all the text kinds in one commit; a way with one value takes one commit for each kind.
  const all = spec.batch || way === 'submodule-address';
  const kinds = all ? TEXT_KINDS(way).filter((n) => spec.batch || MANY[way].can(KINDS[n].value)) : [kind];
  const value = spec.batch ? kinds.map((n) => KINDS[n].value).join('\n') : kinds.map((n) => KINDS[n].value);
  const opts = all ? { privateListCommand: own.privateListCommand, ...Object.assign({}, ...kinds.map((n) => KINDS[n].opts || {})) } : own;
  const key = `${way}/${all ? 'all' : kind}/${pre === realPre && msg === realMsg ? 'real' : 'other'}`;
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
    case 'submodule-address': submodules(d, [v].flat()); break;
    case 'symlink-target': linksOf(d, v); break;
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
// (one line each); a way that carries one value (a name, a ref, an address) takes one file, ref or commit for each kind, in one push.
export function cells(way, kinds = KIND_NAMES, opts = {}) {
  const spec = WAYS[way]; const out = {}; const together = []; const apart = [];
  for (const kind of kinds) {
    // one value for each kind, all in one push; a kind that push does not catch is pushed again on its own, and that answer counts
    if (!spec.batch && MANY[way] && !KINDS[kind].file && !KINDS[kind].plainOf && !limitOf(KINDS[kind], way)) {
      if (MANY[way].can(KINDS[kind].value)) apart.push(kind); else out[kind] = { state: 'cannot', why: 'git cannot carry this value there' };
      continue;
    }
    if (spec.batch && !KINDS[kind].file && !limitOf(KINDS[kind], way)) together.push(kind); else out[kind] = cellOne(way, kind, opts);
  }
  if (apart.length) {
    // the author check is on only for the identity kind, as in a push of one value
    const merged = Object.assign(spec.identity ? { allowedNames: undefined, allowedEmails: undefined } : {}, ...apart.map((k) => KINDS[k].opts || {}));
    const bad = pushMany(way, apart.map((k) => KINDS[k].value), merged, opts);
    const clean = cleanRun(pushMany(way, [spec.plain || PLAIN], merged, opts));
    for (const kind of apart) {
      const hit = clean && seenAt(bad, KINDS[kind].rule, KINDS[kind].placeOf || spec.place) && (warns(KINDS[kind].rule) || !bad.pass);
      out[kind] = hit ? { state: 'caught' } : cellOne(way, kind, opts);
    }
  }
  if (together.length) {
    const value = together.map((k) => KINDS[k].value).join('\n');
    const merged = Object.assign({}, ...together.map((k) => KINDS[k].opts || {}));
    const bad = pushWithOpts(way, value, merged, opts);
    const good = pushWithOpts(way, PLAIN, merged, opts);
    const clean = cleanRun(good);
    for (const kind of together) {
      const hit = seenAt(bad, KINDS[kind].rule, KINDS[kind].placeOf || spec.place);
      out[kind] = !hit ? { state: 'missed', why: `no ${KINDS[kind].rule} at ${way}; saw ${sawOf(bad)}` }
        : !clean ? { state: 'missed', why: 'the push without the plant did not pass' } : { state: 'caught' };
    }
  }
  return out;
}
export const cell = (way, kind, opts = {}) => cells(way, [kind], opts)[kind];
export function pushWithOpts(way, value, kopts, { runPush = realPush, extra = {} } = {}) {
  const w = world(); const planted = (typeof way === 'string' ? WAYS[way] : way).build(w, value, {});
  if (!planted) return null;
  const lines = planted.refs.map(([ref, sha]) => `${ref} ${sha} ${ref} ${'0'.repeat(40)}\n`).join('');
  return runPush({ dir: w.work, lines, remote: 'origin', url: w.remote, opts: { findingsDir: mk('mx-f-'), privateListCommand: listCmd(), allowedNames: [OK_ID.name], allowedEmails: [OK_ID.email], ...kopts, ...extra }, env: { ...GIT_ENV, PATH: process.env.PATH, HOME: path.dirname(w.work) } });
}

// The ways in groups of about equal cost: each group is one test file, so the files run side by side.
export const GROUPS = [
  ['file-name', 'branch-name', 'tag-name', 'new-line', 'changed-line'],
  ['author-name', 'author-email', 'committer-name', 'tag-message', 'commit-message'],
  ['committer-email', 'renamed-file', 'archive-name', 'merge-added-line'],
  ['submodule-address', 'new-file', 'conflict-resolution', 'added-then-removed', 'renamed-file-edited', 'picture-metadata', 'archive-zip', 'archive-tar-gz', 'symlink-target'],
];
