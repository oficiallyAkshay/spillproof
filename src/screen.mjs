// The screen command's rules: one payload about to be published, one place, a verdict.
// It wraps the general text rules (private word list, paths, hosts, personal emails), the file allowlist, key shapes
// and a picture check by hash. Node only: no gitleaks, no network. Findings carry a rule id, the place and a line number,
// never the matched text.
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { loadScreen } from './diffscan.mjs';
import { checkPath, IMAGE_EXT } from './allowlist.mjs';

export const PLACES = ['contents', 'filename', 'commit-message', 'branch-name', 'author-email', 'pr-text', 'pr-comment'];

// Key shapes are built from pieces so no line of this file is itself key-shaped.
const j = (...p) => new RegExp(p.join(''));
const KEY_SHAPES = [
  j('s', 'k-[A-Za-z0-9_-]{20,}'),
  j('s', 'k_(?:live|test)_[A-Za-z0-9]{16,}'),
  j('gh', '[pousr]_[A-Za-z0-9]{30,}'),
  j('github', '_pat_[A-Za-z0-9_]{30,}'),
  j('xo', 'x[abprs]-[A-Za-z0-9-]{10,}'),
  j('AK', 'IA[0-9A-Z]{16}'),
  j('AI', 'za[0-9A-Za-z_-]{35}'),
  j('npm', '_[A-Za-z0-9]{30,}'),
  j('-----BEGIN ', '[A-Z ]*PRIVATE KEY-----'),
  j('eyJ', '[A-Za-z0-9_-]{8,}\\.eyJ[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}'),
];
const SIGNATURES = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from([0xff, 0xd8, 0xff]), Buffer.from('GIF87a'), Buffer.from('GIF89a')];
const DATA_URI = /data:image\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/=]+)/gi;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const isImageName = (n) => IMAGE_EXT.has((n.split('.').pop() || '').toLowerCase()) && n.includes('.');

// The set of approved picture hashes: a file of SHA-256 hex lines (# comments allowed). A missing file is an empty set, so
// every picture is unapproved.
export function loadApproved(file) {
  const out = new Set();
  if (!file) return out;
  let t; try { t = fs.readFileSync(file, 'utf8'); } catch { return out; }
  for (const l of t.split('\n')) { const h = l.trim().toLowerCase(); if (/^[0-9a-f]{64}$/.test(h)) out.add(h); }
  return out;
}

const B85 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~';
// The whole file of a git "literal" binary patch, or null when the lines cannot be read (a delta patch, a bad group).
function decodeLiteral(lines) {
  const m = /^literal (\d+)$/.exec(lines[0] || '');
  if (!m) return null;
  const bytes = [];
  for (const l of lines.slice(1)) {
    const c = l.charCodeAt(0);
    const n = c >= 65 && c <= 90 ? c - 64 : c >= 97 && c <= 122 ? c - 96 : 0;
    if (!n) return null;
    const row = [];
    for (let i = 1; i + 5 <= l.length; i += 5) {
      let acc = 0;
      for (let k = 0; k < 5; k++) { const d = B85.indexOf(l[i + k]); if (d < 0) return null; acc = acc * 85 + d; }
      if (acc > 0xffffffff) return null;
      row.push((acc >>> 24) & 255, (acc >>> 16) & 255, (acc >>> 8) & 255, acc & 255);
    }
    if (row.length < n) return null;
    bytes.push(...row.slice(0, n));
  }
  try { const out = zlib.inflateSync(Buffer.from(bytes)); return out.length === Number(m[1]) ? out : null; } catch { return null; }
}

// Returns [{ rule, place, line }]. screen: from loadScreen; approved: Set of hashes.
export function screenPayload(place, buf, { screen, approved = new Set() }) {
  const out = [];
  const add = (rule, line) => out.push({ rule, place, line });
  const text = buf.toString('utf8');
  const lines = text.split('\n');
  const blobs = []; // whole files decoded from binary patches
  const named = new Map(); // file name -> blob or null, for files in the patch
  let file = null; let bin = null; let binStart = 0;
  const closeBin = () => { if (bin) { const b = decodeLiteral(bin); if (b) blobs.push(b); if (file !== null && !named.get(file)) named.set(file, b); bin = null; } };
  lines.forEach((l, i) => {
    const n = i + 1;
    if (bin) { if (l === '') { closeBin(); } else { bin.push(l); } return; }
    if (l === 'GIT binary patch') { bin = []; binStart = n; if (file !== null && !named.has(file)) named.set(file, null); return; }
    const d = /^diff --git a\/(.+) b\/(.+)$/.exec(l);
    if (d) {
      file = d[2]; if (!named.has(file)) named.set(file, null);
      for (const r of screen.scan(file)) add(r, n);
      const pr = checkPath(file); if (pr) add(pr, n);
      return;
    }
    const ref = /^ref (.+)$/.exec(l);
    if (ref && i === 0 && place !== 'pr-text' && place !== 'pr-comment') { if (isImageName(ref[1])) add('unapproved-picture', n); }
    const em = /^(?:Author|Commit|From):\s.*<([^>@\s]+)@[^>\s]+>/.exec(l);
    if (em && isImageName(em[1])) add('unapproved-picture', n);
    for (const r of screen.scan(l)) add(r, n);
    for (const re of KEY_SHAPES) if (re.test(l)) { add('key', n); break; }
  });
  closeBin();
  // A picture is allowed only when its whole bytes are on the approved list.
  for (const m of text.matchAll(DATA_URI)) {
    let b; try { b = Buffer.from(m[1], 'base64'); } catch { b = null; }
    if (!b || !approved.has(sha(b))) add('unapproved-picture', text.slice(0, m.index).split('\n').length);
  }
  const okBlobs = blobs.filter((b) => approved.has(sha(b)));
  // Raw pictures (a push carries each file whole): the end of a picture is its end marker, the next picture, or the end of the payload.
  let rawApproved = 0;
  const starts = SIGNATURES.flatMap((sig) => { const r = []; for (let at = buf.indexOf(sig); at >= 0; at = buf.indexOf(sig, at + 1)) r.push(at); return r; }).sort((x, y) => x - y);
  starts.forEach((at, k) => {
    const ends = new Set([buf.length, starts[k + 1] ?? buf.length]);
    const iend = buf.indexOf('IEND', at); if (iend >= 0) ends.add(Math.min(iend + 8, buf.length));
    for (let e = buf.indexOf(Buffer.from([0xff, 0xd9]), at), c = 0; e >= 0 && c < 16; e = buf.indexOf(Buffer.from([0xff, 0xd9]), e + 1), c++) ends.add(e + 2);
    const nl = buf[buf.length - 1] === 10 ? buf.length - 1 : buf.length; ends.add(nl);
    const ok = okBlobs.some((b) => buf.subarray(at, at + b.length).equals(b)) || [...ends].some((e) => e > at && approved.has(sha(buf.subarray(at, e))));
    if (ok) rawApproved++; else add('unapproved-picture', buf.subarray(0, at).toString('utf8').split('\n').length);
  });
  // A picture file name needs its approved bytes in the payload: from a decoded patch, or a raw copy matched above.
  let unproven = 0;
  for (const [f, b] of named) if (isImageName(f) && !(b && approved.has(sha(b)))) unproven++;
  if (unproven > Math.max(rawApproved - okBlobs.length, 0)) add('unapproved-picture', 0);
  return out;
}

// { problems, run(place, buf) }: problems is non-empty when the screen cannot be trusted (a missing word list).
export function makeScreen({ wordlist, patternFile, pictures, env = process.env, noList = false } = {}) {
  const s = loadScreen({ wordlist, patternFile, env, noList });
  const approved = loadApproved(pictures || env.SPILLPROOF_APPROVED_PICTURES);
  return { problems: s.problems, run: (place, buf) => screenPayload(place, buf, { screen: s, approved }) };
}
