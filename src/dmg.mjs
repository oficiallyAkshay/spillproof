// Reads a macOS disk image (.dmg, the UDIF layout) in this process: its data blocks are stored raw, zlib-packed or LZMA-packed, and the
// bytes of the disk they make up hold the packed files as plain data. Returns { data } (the disk bytes, empty blocks left out)
// or { why } when the image cannot be read whole (encrypted, a block kind not opened here, damaged, or past the size limit).
import zlib from 'node:zlib';
import { unxz } from './lzma.mjs';

const MAX_DISK = 256 << 20;
const KINDS = { 0: 'zero', 1: 'raw', 2: 'ignore', 0x80000005: 'zlib', 0x80000008: 'lzma' };

export function readDmg(buf) {
  if (buf.length >= 8 && buf.toString('latin1', 0, 8) === 'encrcdsa') return { why: 'the disk image is encrypted' };
  if (buf.length < 512 || buf.toString('latin1', buf.length - 512, buf.length - 508) !== 'koly') return { why: 'the disk image has no UDIF trailer' };
  const k = buf.length - 512;
  const xmlOff = Number(buf.readBigUInt64BE(k + 216)); const xmlLen = Number(buf.readBigUInt64BE(k + 224));
  if (!xmlLen || xmlOff + xmlLen > k) return { why: 'the disk image has no block map' };
  const xml = buf.toString('utf8', xmlOff, xmlOff + xmlLen);
  const at = xml.indexOf('<key>blkx</key>'); if (at < 0) return { why: 'the disk image has no block map' };
  const section = xml.slice(at, xml.indexOf('</array>', at) + 8);
  const parts = []; let total = 0;
  for (const m of section.matchAll(/<data>([\s\S]*?)<\/data>/g)) {
    const mish = Buffer.from(m[1].replace(/\s+/g, ''), 'base64');
    if (mish.length < 204 || mish.toString('latin1', 0, 4) !== 'mish') return { why: 'the disk image has a damaged block map' };
    const n = mish.readUInt32BE(200); if (mish.length < 204 + n * 40) return { why: 'the disk image has a damaged block map' };
    const base = Number(mish.readBigUInt64BE(24));
    for (let i = 0; i < n; i++) {
      const o = 204 + i * 40; const type = mish.readUInt32BE(o);
      if (type === 0xffffffff || type === 0x7ffffffe) continue;
      const kind = KINDS[type];
      if (!kind) return { why: `the disk image has a block kind that is not opened here (0x${type.toString(16)})` };
      if (kind === 'zero' || kind === 'ignore') continue;
      const sectors = Number(mish.readBigUInt64BE(o + 16));
      const off = base + Number(mish.readBigUInt64BE(o + 24)); const len = Number(mish.readBigUInt64BE(o + 32));
      if (off + len > k) return { why: 'the disk image has a block past its end' };
      const body = buf.subarray(off, off + len);
      let data;
      if (kind === 'raw') data = body;
      else { try { const max = Math.max(1, sectors * 512); data = kind === 'lzma' ? unxz(body, max) : zlib.inflateSync(body, { maxOutputLength: max }); } catch { return { why: 'the disk image has a damaged block' }; } }
      total += data.length; if (total > MAX_DISK) return { why: 'the disk image is too large to read' };
      parts.push(data);
    }
  }
  return { data: Buffer.concat(parts) };
}
