// One downloaded file of an audit (a release file or a picture), and the record of the release files already read.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readDmg } from './dmg.mjs';
import { readArchive, isArchive } from './archive.mjs';
import { cleanEnv } from './env.mjs';
import { ROOT } from './selfcheck.mjs';
import { textFindings, GITLEAKS } from './gitleaks.mjs';
import { imageMetadata, exiftoolPath, exiftoolHasMeta } from './images.mjs';
import { bytesRule, textRule } from './exports.mjs';
import { IMAGE_EXT } from './allowlist.mjs';
import { isBinary } from './files.mjs';

export const MAX_ASSET = 200 * 1024 * 1024;

// One downloaded file: image metadata, database or message export bytes, key and private text, and (for an archive) its files.
// The code extension a text keeps when it is scanned: a code file inside an archive, and the disk of a disk image (it holds the app's
// scripts), are read as code, where a property read of a field named local, lan or internal is no host name.
const CODE_EXT = /^(?:mjs|cjs|js|jsx|ts|tsx|mts|cts|vue|svelte|astro|py|rb|go|rs|java|kt|swift|c|h|cc|cpp|cs|php)$/;
const codeExt = (ext, name) => (name === 'disk.bin' ? '.js' : CODE_EXT.test(ext) ? `.${ext}` : '');

export function checkAsset(where, name, buf, env, extraToml, imageOnly = false) {
  const findings = []; const unreadable = [];
  const add = (rule, w = where) => findings.push({ rule, file: w });
  if (buf.length > MAX_ASSET) return { findings, unreadable: [`${where} is too large to read`] };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spillproof-asset-'));
  try {
    const scanned = [];
    const one = (w, n, b) => {
      const ext = path.extname(n).slice(1).toLowerCase();
      const byBytes = bytesRule(b); if (byBytes) add(byBytes, w);
      const abs = path.join(dir, `f.${ext || 'bin'}`);
      fs.writeFileSync(abs, b);
      const isImg = IMAGE_EXT.has(ext) || (!ext && imageOnly);
      if (isImg || imageOnly) {
        const meta = imageMetadata(abs, ext || 'png');
        if (!meta) add('binary-file', w); else for (const m of meta) { add('image-metadata', w); scanned.push([w, m.text]); }
        if (exiftoolPath() && exiftoolHasMeta(abs)) add('image-metadata', w);
        if (ext !== 'svg') return;
      }
      scanned.push([w, b.toString(isBinary(b) ? 'latin1' : 'utf8'), codeExt(ext, n)]);
      if (!isBinary(b)) { const r = textRule(b.toString('utf8'), w); if (r) add(r, w); }
    };
    const ext = path.extname(name).toLowerCase();
    const isArc = /\.(?:tar\.gz|tgz|tar|gz)$/i.test(name) || ext === '.zip';
    if (isArc) {
      // Read in this process, with the limits of archive.mjs: no program is started and nothing is unpacked to disk.
      const a = readArchive(buf);
      if (a.unreadable) unreadable.push(`${where} is an archive that could not be opened`);
      else if (!a.files.length && !isArchive(buf)) one(where, name, buf);
      else for (const f of a.files) { const n = f.name || name.replace(/\.gz$/i, ''); try { one(`${where}!${n}`, n, f.data); } catch { unreadable.push(`${where}!${n} could not be read`); } }
    } else if (ext === '.dmg') {
      const d = readDmg(buf);
      if (d.why) unreadable.push(`${where} is a disk image that this audit cannot open: ${d.why}`);
      else one(`${where}!disk`, 'disk.bin', d.data);
    } else if (/\.(?:gz|bz2|xz|7z|rar|zst|jar|whl|deb|rpm|pkg|msi|exe)$/i.test(name)) {
      unreadable.push(`${where} is a packed file that this audit cannot open`);
    } else one(where, name, buf);
    if (scanned.length) {
      const tf = textFindings(scanned, env, extraToml);
      if (tf.fault) unreadable.push(tf.fault.split('\n')[0].slice(0, 200)); else findings.push(...tf.findings.map((f) => ({ rule: f.rule, file: f.file })));
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  return { findings, unreadable };
}

// Every module this file reaches through its imports, so a new import is covered without a list to keep.
function modulesOf(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const m of fs.readFileSync(file, 'utf8').matchAll(/from '(\.\/[^']+)'/g)) modulesOf(path.resolve(path.dirname(file), m[1]), seen);
  return seen;
}

// One hash over all that decides what a file scan finds: this code, the public rules, the private list, gitleaks and exiftool.
export function scanPrint({ extraToml = '', env = process.env, files } = {}) {
  const h = crypto.createHash('sha256');
  const list = files || [...[...modulesOf(path.join(ROOT, 'src', 'asset.mjs'))].sort(), path.join(ROOT, 'rules', 'public.toml'), path.join(ROOT, 'policy.json')];
  for (const f of list) h.update(path.basename(f)).update('\0').update(fs.readFileSync(f)).update('\0');
  const v = spawnSync(env.SPILLPROOF_GITLEAKS || GITLEAKS, ['version'], { env: cleanEnv(), encoding: 'utf8' });
  return h.update(`${v.status}\0${v.stdout}\0${Boolean(exiftoolPath())}\0`).update(extraToml).digest('hex');
}

// The release files read before: <dir>/read-<repository hash>.jsonl (mode 600), the scan print first, then one line for each file with its rules and
// inner places, never found text. Another print (new rules, a new word in the private list) starts it again, so every file is read again.
// A line is written as soon as a file is read, so a stopped audit keeps them. A record that cannot be used only makes the audit slower.
export function readFiles({ dir, name, extraToml, env, print = scanPrint({ extraToml, env }) }) {
  const file = path.join(dir, `read-${crypto.createHash('sha1').update(name).digest('hex').slice(0, 12)}.jsonl`);
  const known = new Map();
  const key = (digest, n) => `${digest} ${n}`;
  let on = true;
  try {
    const [first, ...lines] = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n') : [''];
    if (first === print) for (const l of lines) { try { const [k, found] = JSON.parse(l); if (Array.isArray(found)) known.set(k, found); } catch { /* a line cut short: its file is read again */ } }
    else { fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); fs.rmSync(file, { force: true }); }
    // A line cut short by a stop must not join the next one.
    fs.appendFileSync(file, first === print ? '\n' : `${print}\n`, { mode: 0o600 });
  } catch { on = false; }
  return {
    get: (digest, n) => (digest ? known.get(key(digest, n)) : undefined),
    add(digest, n, bytes, found) {
      // `bytes` is a Buffer, or { sha } when a helper process already hashed it.
      const sha = Buffer.isBuffer(bytes) ? crypto.createHash('sha256').update(bytes).digest('hex') : bytes?.sha;
      if (!on || !digest || !sha || digest !== `sha256:${sha}`) return;
      known.set(key(digest, n), found);
      try { fs.appendFileSync(file, `${JSON.stringify([key(digest, n), found])}\n`); } catch { on = false; }
    },
  };
}
