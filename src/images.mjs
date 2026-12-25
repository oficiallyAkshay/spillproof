// Image metadata check. If exiftool is present it is used as well; otherwise the
// built-in header scanner is the only check (reported in the result notes).
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { cleanEnv, findTool } from './env.mjs';

let exif; // cached lookup
export function exiftoolPath() {
  if (exif !== undefined) return exif;
  return (exif = findTool('exiftool', ['/usr/local/bin/exiftool', '/opt/homebrew/bin/exiftool', '/usr/bin/exiftool']));
}

function pngMeta(b) {
  const out = [];
  if (b.length < 8 || b.readUInt32BE(0) !== 0x89504e47) return out;
  let o = 8;
  while (o + 12 <= b.length) {
    const len = b.readUInt32BE(o); const type = b.toString('latin1', o + 4, o + 8);
    if (['tEXt', 'zTXt', 'iTXt', 'eXIf'].includes(type)) out.push({ text: b.toString('latin1', o + 8, Math.min(o + 8 + len, b.length)) });
    if (type === 'IEND') break;
    o += 12 + len;
  }
  return out;
}

function jpgMeta(b) {
  const out = [];
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return out;
  let o = 2;
  while (o + 4 <= b.length && b[o] === 0xff) {
    const m = b[o + 1];
    if (m === 0xda || m === 0xd9) break;
    if (m === 0xff) { o++; continue; }
    const len = b.readUInt16BE(o + 2);
    const flagged = m === 0xfe || (m >= 0xe1 && m <= 0xef && m !== 0xe2 && m !== 0xee);
    if (flagged) out.push({ text: b.toString('latin1', o + 4, Math.min(o + 2 + len, b.length)) });
    o += 2 + len;
  }
  return out;
}

function svgMeta(text) {
  const out = []; const re = /<metadata|<dc:|<cc:|<rdf:|inkscape:|sodipodi:|xmlns:(?:dc|cc|rdf|inkscape|sodipodi)|<!--\s*(?:generator|created)|created with/i;
  text.split('\n').forEach((l, i) => { if (re.test(l)) out.push({ text: l, line: i + 1 }); });
  return out;
}

function gifMeta(b) {
  const s = b.toString('latin1');
  return /XMP DataXMP/.test(s) || b.includes(Buffer.from([0x21, 0xfe])) ? [{ text: s }] : [];
}

// WebP keeps EXIF and XMP in RIFF chunks that may sit after the image data: walk every chunk.
// A size past the end clips the payload and ends the walk. The first-block search stays as a floor.
function webpMeta(b) {
  const out = [];
  let o = 12;
  while (o + 8 <= b.length) {
    const len = b.readUInt32LE(o + 4); const type = b.toString('latin1', o, o + 4);
    if (type === 'EXIF' || type === 'XMP ') out.push({ text: b.toString('latin1', o + 8, Math.min(o + 8 + len, b.length)) });
    o += 8 + len + (len & 1);
  }
  const head = b.toString('latin1', 0, 65536);
  if (!out.length && /EXIF|XMP /.test(head)) out.push({ text: head });
  return out;
}

// The file's first bytes, not its name, pick the parser.
function kindOf(b) {
  if (b.length >= 8 && b.readUInt32BE(0) === 0x89504e47) return 'png';
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xd8) return 'jpg';
  if (b.length >= 6 && /^GIF8[79]a$/.test(b.toString('latin1', 0, 6))) return 'gif';
  if (b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}
const PARSE = { png: pngMeta, jpg: jpgMeta, gif: gifMeta, webp: webpMeta };

// Returns [{ line, text }] of metadata blocks found. `rule` is always image-metadata.
// Returns null when the name says png, jpg, jpeg, gif or webp but the bytes are no format parsed here:
// the caller reports that file as binary, never skips it.
export function imageMetadata(file, ext) {
  let b;
  try { b = fs.readFileSync(file); } catch { return []; }
  const kind = kindOf(b);
  if (kind) return PARSE[kind](b);
  if (ext === 'svg') return svgMeta(b.toString('utf8'));
  return null;
}

export function exiftoolHasMeta(file) {
  const p = exiftoolPath(); if (!p) return false;
  const r = spawnSync(p, ['-j', '-Artist', '-Author', '-Creator', '-Copyright', '-Software', '-GPS:all', '-XMP:all', file], { env: cleanEnv(), encoding: 'utf8' });
  try { const j = JSON.parse(r.stdout)[0] || {}; return Object.keys(j).some((k) => k !== 'SourceFile'); } catch { return false; }
}

// The metadata text of an image given as bytes (any name): one string for each block, or [] for no block or no image.
export function metadataTexts(b) {
  const kind = kindOf(b);
  return kind ? PARSE[kind](b).map((m) => m.text) : [];
}
