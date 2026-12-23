#!/usr/bin/env node
// Writes your PLAIN private list (one term per line, mode 600) at a path outside every repository.
// Prints ONLY a count. The list holds personal data: run it on your own machine, and confirm the content.
// Through build-wordlist --extra-file, the same file becomes part of the hashed list.
//
// Sources (read only):
//   --memory-dir DIR      *.md files; lines "category: value" (optionally after "- ") for the categories
//                         email, phone, address, family, friend(s), astrology, project(s)
//   --contacts-file FILE  a vCard export: FN, EMAIL, TEL and ADR lines (grouped and folded lines too)
//   the global git config (name, email), as build-wordlist reads it
//   --marker TOKEN        one exact token to add as it is (for example a marker that heads private notes)
// usage: write-privatelist.mjs [--out FILE] [--memory-dir DIR] [--contacts-file FILE] [--marker TOKEN] [--gitconfig FILE]
//   without --out the path comes from SPILLPROOF_PRIVATE_LIST. A path inside any git repository is refused.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseCli, usageFail } from '../src/cli.mjs';
import { privateListPath } from '../src/env.mjs';

const USAGE = 'usage: write-privatelist [--out FILE] [--memory-dir DIR] [--contacts-file FILE] [--marker TOKEN] [--gitconfig FILE] [--help]';
const CATEGORY = /^\s*(?:[-*]\s*)?(email|phone|address|family|friends?|astrology|projects?)\s*:\s*(.+?)\s*$/i;

export function insideRepo(p) {
  let d = path.resolve(p);
  while (!fs.existsSync(d)) d = path.dirname(d);
  d = fs.realpathSync(d);
  if (!fs.statSync(d).isDirectory()) d = path.dirname(d);
  for (;;) {
    if (fs.existsSync(path.join(d, '.git'))) return true;
    const up = path.dirname(d);
    if (up === d) return false;
    d = up;
  }
}

// A phone number is listed as typed, as digits, and (ten or more digits) in the grouped forms a text shows.
function phoneForms(v) {
  const digits = v.replace(/\D/g, '');
  if (digits.length < 7) return [v];
  const out = [v, digits];
  if (digits.length >= 10) { const [a, b, c] = [digits.slice(-10, -7), digits.slice(-7, -4), digits.slice(-4)]; out.push(`${a} ${b} ${c}`, `${a}-${b}-${c}`); }
  return out;
}

function main(flags) {
  const opt = (n) => flags[n.slice(2)];
  const out = opt('--out') || privateListPath();
  if (!out) usageFail('write-privatelist', 'no output path: pass --out FILE or set SPILLPROOF_PRIVATE_LIST', USAGE);
  if (insideRepo(out)) usageFail('write-privatelist', 'refused: the output path is inside a repository', USAGE);

  // A source the caller named must be readable: a usage fault (exit 2), not a bare failure.
  const mem = opt('--memory-dir'); const contacts = opt('--contacts-file'); const gitconfig = opt('--gitconfig');
  const need = (flag, p, dir) => {
    try { if (fs.statSync(p).isDirectory() !== dir) throw Object.assign(new Error(), { code: dir ? 'ENOTDIR' : 'EISDIR' }); if (dir) fs.readdirSync(p); else fs.closeSync(fs.openSync(p, 'r')); }
    catch { usageFail('write-privatelist', `${flag} ${p} cannot be read`, USAGE); }
  };
  if (mem) need('--memory-dir', mem, true);
  if (contacts) need('--contacts-file', contacts, false);
  if (gitconfig) need('--gitconfig', gitconfig, false);

  const terms = new Set();
  const add = (s) => { s = (s || '').trim(); if (s.length >= 3) terms.add(s); };
  const addValue = (cat, v) => {
    if (cat === 'phone') phoneForms(v).forEach(add);
    else if (cat === 'email') add(v);
    else v.split(/[,;]/).forEach(add);
  };
  if (opt('--marker')) add(opt('--marker'));

  try {
    for (const l of fs.readFileSync(gitconfig || path.join(os.homedir(), '.gitconfig'), 'utf8').split('\n')) {
      const m = /^\s*(name|email)\s*=\s*(.+?)\s*$/.exec(l); if (m) add(m[2].replace(/^"|"$/g, ''));
    }
  } catch { /* none */ }

  if (mem) for (const e of fs.readdirSync(mem, { recursive: true })) {
    if (!String(e).endsWith('.md')) continue;
    for (const l of fs.readFileSync(path.join(mem, String(e)), 'utf8').split('\n')) {
      const m = CATEGORY.exec(l); if (m) addValue(m[1].toLowerCase(), m[2]);
    }
  }

  // A line that starts with a space or a tab continues the line before it (vCard folding); an
  // optional group prefix ("item1.") may come before the property name, as Apple Contacts writes it.
  if (contacts) for (const l of fs.readFileSync(contacts, 'utf8').replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    const m = /^(?:[\w-]+\.)?(FN|EMAIL|TEL|ADR)[^:]*:(.*)$/i.exec(l); if (!m) continue;
    const k = m[1].toUpperCase();
    if (k === 'TEL') addValue('phone', m[2].trim());
    else if (k === 'EMAIL') addValue('email', m[2].trim());
    else for (const part of (k === 'ADR' ? m[2].split(';') : [m[2]])) add(part);
  }

  fs.mkdirSync(path.dirname(out), { recursive: true, mode: 0o700 });
  fs.writeFileSync(out, `${[...terms].sort().join('\n')}\n`, { mode: 0o600 });
  fs.chmodSync(out, 0o600);
  console.log(`private list written: count=${terms.size}`);
}

const flags = parseCli('write-privatelist', USAGE, { options: { help: { type: 'boolean', short: 'h' }, out: { type: 'string' }, 'memory-dir': { type: 'string' }, 'contacts-file': { type: 'string' }, marker: { type: 'string' }, gitconfig: { type: 'string' } } }).values;
if (flags.help) { console.log(USAGE); process.exit(0); }
try { main(flags); } catch (e) { console.error(`write-privatelist failed: ${e && e.code ? e.code : 'error'}`); process.exit(1); }
