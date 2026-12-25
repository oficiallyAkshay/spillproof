// Reads a packed file a push adds: a zip, a tar, a gzip of either, and an archive inside an archive, in this process (no program is
// started and nothing is written to disk). Returns { files: [{ name, data }] } or { unreadable: true } when the bytes name a
// format that cannot be read (a damaged or encrypted zip, a size past the limits): a push never counts that as clean.
import zlib from 'node:zlib';

const MAX_TOTAL = 64 << 20; const MAX_FILES = 5000; const MAX_DEPTH = 3;

const isZip = (b) => b.length >= 22 && b.readUInt32LE(0) === 0x04034b50;
const isGzip = (b) => b.length >= 18 && b[0] === 0x1f && b[1] === 0x8b;
function isTar(b) {
  if (b.length < 512) return false;
  const stored = parseInt(b.toString('latin1', 148, 154).replace(/\0.*$/, '').trim() || 'x', 8);
  if (Number.isNaN(stored)) return false;
  let sum = 0; for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : b[i];
  return sum === stored;
}
// Packed formats that are not opened here (bzip2, xz, 7-zip, rar): a push holding one is named as not read, never passed as clean.
export const isOtherPacked = (b) => b.length >= 6 && (b.toString('latin1', 0, 3) === 'BZh' && b[3] >= 0x31 && b[3] <= 0x39 && b[4] === 0x31 || b.toString('latin1', 1, 5) === '7zXZ' && b[0] === 0xfd || b.toString('latin1', 0, 2) === '7z' && b[2] === 0xbc && b[3] === 0xaf || b.toString('latin1', 0, 4) === 'Rar!');
export const isArchive = (b) => isZip(b) || isGzip(b) || isTar(b);

function zipFiles(b, budget) {
  let end = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) if (b.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  if (end < 0) return null;
  const count = b.readUInt16LE(end + 10); let o = b.readUInt32LE(end + 16);
  const files = [];
  for (let n = 0; n < count; n++) {
    if (o + 46 > b.length || b.readUInt32LE(o) !== 0x02014b50) return null;
    const flags = b.readUInt16LE(o + 8); const method = b.readUInt16LE(o + 10); const comp = b.readUInt32LE(o + 20);
    const nameLen = b.readUInt16LE(o + 28); const extra = b.readUInt16LE(o + 30); const comment = b.readUInt16LE(o + 32); const local = b.readUInt32LE(o + 42);
    const name = b.toString('utf8', o + 46, o + 46 + nameLen);
    o += 46 + nameLen + extra + comment;
    if (name.endsWith('/')) continue;
    if (flags & 1 || local + 30 > b.length || b.readUInt32LE(local) !== 0x04034b50) return null;
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28);
    const body = b.subarray(start, start + comp);
    let data;
    try { data = method === 0 ? body : method === 8 ? zlib.inflateRawSync(body, { maxOutputLength: budget.left }) : null; } catch { return null; }
    if (!data) return null;
    budget.left -= data.length; if (budget.left < 0) return null;
    files.push({ name, data });
  }
  return files;
}

function tarFiles(b, budget) {
  const files = []; let o = 0;
  while (o + 512 <= b.length) {
    const h = b.subarray(o, o + 512);
    if (h.every((x) => x === 0)) break;
    if (!isTar(h)) return null;
    let name = h.toString('utf8', 0, 100).replace(/\0.*$/, ''); const prefix = h.toString('utf8', 345, 500).replace(/\0.*$/, '');
    if (prefix) name = `${prefix}/${name}`;
    const size = parseInt(h.toString('latin1', 124, 136).replace(/\0.*$/, '').trim() || '0', 8); const type = String.fromCharCode(h[156] || 48);
    if (Number.isNaN(size) || o + 512 + size > b.length) return null;
    const data = b.subarray(o + 512, o + 512 + size);
    if (type === '0' || type === '\0' || type === '7') { files.push({ name, data }); budget.left -= size; if (budget.left < 0) return null; }
    else if (type === '2' || type === '1') files.push({ name, data: Buffer.from(h.toString('utf8', 157, 257).replace(/\0.*$/, '')) });
    else if (type === 'x' || type === 'g' || type === 'L') files.push({ name: `${name}#header`, data });
    o += 512 + Math.ceil(size / 512) * 512;
    if (files.length > MAX_FILES) return null;
  }
  return files;
}

// Every file in an archive, nested archives opened and named `outer!inner`.
export function readArchive(buf, depth = 0, budget = { left: MAX_TOTAL }) {
  if (depth > MAX_DEPTH) return { unreadable: true };
  let files;
  if (isZip(buf)) files = zipFiles(buf, budget);
  else if (isGzip(buf)) { try { files = [{ name: '', data: zlib.gunzipSync(buf, { maxOutputLength: budget.left }) }]; } catch { files = null; } if (files) budget.left -= files[0].data.length; }
  else if (isTar(buf)) files = tarFiles(buf, budget);
  else return { files: [] };
  if (!files) return { unreadable: true };
  const out = [];
  for (const f of files) {
    if (isArchive(f.data) && !(f.data === buf)) {
      const inner = readArchive(f.data, depth + 1, budget);
      if (inner.unreadable) return inner;
      if (f.name) out.push({ name: f.name, data: Buffer.alloc(0) });
      for (const g of inner.files) out.push({ name: f.name && g.name ? `${f.name}!${g.name}` : f.name || g.name, data: g.data });
    } else out.push(f);
    if (out.length > MAX_FILES) return { unreadable: true };
  }
  return { files: out };
}
