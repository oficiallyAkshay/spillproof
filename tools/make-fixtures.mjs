// One-off generator for the binary fixtures and the TEST word list (run once, then freeze).
// All content is synthetic and labelled FAKE.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { writeWordlist } from '../src/wordlist.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) { const t = Buffer.from(type, 'latin1'); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, c]); }
function png(text) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2;
  const parts = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr)];
  if (text) for (const [k, v] of Object.entries(text)) parts.push(chunk('tEXt', Buffer.from(`${k}\0${v}`, 'latin1')));
  parts.push(chunk('IDAT', zlib.deflateSync(Buffer.from([0, 120, 120, 120]))), chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}
const w = (rel, buf) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); };
w('fixtures/clean/tree/images/logo.png', png());
w('fixtures/leaks/07-image-metadata/tree/images/avatar.png', png({ Author: 'Fake Author FAKE', Software: 'FakeEditor FAKE 0.0' }));
// TEST word list: holds the hash of one synthetic token only.
writeWordlist(path.join(root, 'fixtures/test-wordlist.hashes'), '00112233445566778899aabbccddeeff', ['zqxfakeprivateword']);
