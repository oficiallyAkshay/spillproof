// Salted-hash word list. Format:
//   # spillproof wordlist v2
//   salt=<hex>
//   count=<n>
//   <sha256 hex>   (one per line)
// hash = sha256(salt + NUL + token). Tokens go through normalizeText (v2; a v1 list is refused).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { wordlistPath } from './env.mjs';

const HEADER = '# spillproof wordlist v2';

// Look-alike letters (Cyrillic, Greek, dotless i) folded to the Latin letter they resemble.
const LOOKALIKE = {
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x',
  'і': 'i', 'ј': 'j', 'ѕ': 's', 'һ': 'h', 'ԁ': 'd', 'ԛ': 'q', 'ԝ': 'w',
  'α': 'a', 'ο': 'o', 'ρ': 'p', 'ν': 'v', 'ι': 'i', 'κ': 'k', 'τ': 't', 'υ': 'u', 'χ': 'x',
  'ı': 'i',
};
const LOOKALIKE_RE = new RegExp(`[${Object.keys(LOOKALIKE).join('')}]`, 'gu');

// Shared by the scanner and the list builder, so the two cannot drift: drop zero-width and other
// format characters (Unicode category Cf), then NFKC. Case is kept.
export const canon = (s) => s.replace(/\p{Cf}/gu, '').normalize('NFKC');
// canon, lower-case, then fold look-alike letters.
export const normalizeText = (s) => canon(s).toLowerCase().replace(LOOKALIKE_RE, (c) => LOOKALIKE[c]);
// Word characters: letters, combining marks and digits of any script.
export const wordsOf = (normalized) => normalized.match(/[\p{L}\p{M}\p{N}]+/gu) || [];
export const trimEdges = (s) => s.replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '');

export const hashToken = (salt, token) => crypto.createHash('sha256').update(salt).update('\0').update(token).digest('hex');

// The list text for these tokens, in memory. Shared by the file writer and the config repository reader.
export function wordlistText(salt, tokens) {
  const hashes = [...new Set([...tokens].map((t) => hashToken(salt, normalizeText(t))))].sort();
  return { text: `${HEADER}\nsalt=${salt}\ncount=${hashes.length}\n${hashes.join('\n')}\n`, count: hashes.length };
}

export function writeWordlist(file, salt, tokens) {
  const { text: body, count } = wordlistText(salt, tokens);
  // Whole or not at all: the list goes to a new file beside the target, and a rename puts it in place. A reader sees the old list or the new one.
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(tmp, body, { mode: 0o600, flag: 'wx' });
    fs.chmodSync(tmp, 0o600);
    fs.renameSync(tmp, file);
  } catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
  return count;
}

// null: unreadable. { stale }: readable but not the current format. { short }: its hashes differ in number
// from its own count line (cut short or padded). The caller says so and treats both as unreadable.
export function loadWordlist(file) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { return null; }
  return parseWordlist(text);
}
export function parseWordlist(text) {
  const head = text.split('\n', 1)[0];
  if (head !== HEADER) return { stale: head.slice(0, 40) };
  let salt = null; let count = null; const set = new Set();
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('salt=')) salt = line.slice(5);
    else if (line.startsWith('count=')) count = line.slice(6);
    else if (/^[0-9a-f]{64}$/.test(line)) set.add(line);
  }
  if (!salt) return null;
  if (count !== String(set.size)) return { short: true };
  return { salt, set, size: set.size, cache: new Map() };
}

// The list builder's settings file (one JSON object): it names the list (`out`) and its sources. Relative paths are read
// from the file's own folder. { settings } or { error } (an unreadable file, an unknown key, a value of the wrong type).
export const BUILD_SETTINGS = { out: 'string', reposRoot: 'string', clones: 'array', clonesFile: 'string', extraFiles: 'array', exclude: 'array', dict: 'string' };
export function readBuildSettings(file) {
  let s;
  try { s = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { error: 'the settings file cannot be read as JSON' }; }
  if (!s || typeof s !== 'object' || Array.isArray(s)) return { error: 'the settings file must hold one JSON object' };
  for (const [k, v] of Object.entries(s)) {
    const type = BUILD_SETTINGS[k];
    if (!type) return { error: `unknown settings key: ${k} (allowed: ${Object.keys(BUILD_SETTINGS).join(', ')})` };
    if (type === 'array' ? !Array.isArray(v) || v.some((x) => typeof x !== 'string') : typeof v !== 'string') return { error: `settings key ${k} must be ${type === 'array' ? 'a list of strings' : 'a string'}` };
  }
  const here = (p) => path.resolve(path.dirname(file), p);
  for (const k of ['out', 'reposRoot', 'clonesFile', 'dict']) if (s[k]) s[k] = here(s[k]);
  for (const k of ['clones', 'extraFiles']) if (s[k]) s[k] = s[k].map(here);
  return { settings: s };
}

// Where the private list is, and the files it is built from. With `wordlistSettings` (the builder's settings file) the list
// is that file's `out` and its sources are the settings file, its extra files, clones file, dictionary and repos root.
// Without it the list is SPILLPROOF_WORDLIST or <SPILLPROOF_HOME>/secret/wordlist.hashes, and its age is not checked.
export function privateListSource(wordlistSettings, env = process.env) {
  if (!wordlistSettings) return { file: wordlistPath(env) };
  const r = readBuildSettings(wordlistSettings);
  if (r.error) return { file: null, error: `the word-list settings file is not usable (${r.error.split(':')[0]})` };
  const s = r.settings;
  return { file: s.out || wordlistPath(env), sources: [wordlistSettings, ...(s.extraFiles || []), s.clonesFile, s.dict, s.reposRoot].filter(Boolean) };
}

// The private list, or the rule and the reason it cannot be used. Never names a path or a word.
//   wordlist-missing: no path, no file, unreadable, an old format, or a count line that does not match (cut short)
//   wordlist-empty:   a whole list that holds no words
//   wordlist-stale:   a source is newer than the list, or cannot be read (the list was not built from what is there now)
export function openPrivateList({ file, sources, error, text } = {}) {
  const missing = (why) => ({ rule: 'wordlist-missing', why });
  if (error) return missing(error);
  if (text === undefined && !file) return missing('the private word list is missing: no path is set');
  const l = text !== undefined ? parseWordlist(text) : loadWordlist(file);
  if (!l) return missing('the private word list is missing or unreadable');
  if (l.stale) return missing('the private word list is in an old format: rebuild it with bin/build-wordlist.mjs');
  if (l.short) return missing('the private word list count line does not match its entries: rebuild it with bin/build-wordlist.mjs');
  if (!l.size) return { rule: 'wordlist-empty', why: 'the private word list holds no words: rebuild it with bin/build-wordlist.mjs from its sources' };
  if (text !== undefined) return { list: l }; // held in memory: no file, so no age or sources to compare
  const built = fs.statSync(file).mtimeMs;
  for (const src of sources || []) {
    let t; try { t = fs.statSync(src).mtimeMs; } catch { return { rule: 'wordlist-stale', why: 'a source of the private word list cannot be read: fix its settings file and rebuild the list' }; }
    if (t > built) return { rule: 'wordlist-stale', why: 'the private word list is older than its sources: rebuild it with bin/build-wordlist.mjs' };
  }
  return { list: l };
}

// Longest private term, in words, that the scanner hashes and the list builder stores as a spaced phrase.
// Shared so the two cannot drift; it covers a full street address.
export const MAX_TERM_WORDS = 6;

// Candidate token views of one line of text: 1 to MAX_TERM_WORDS word n-grams over alnum runs,
// plus "compact" whitespace-delimited pieces (emails, domains, paths).
export function* tokensOf(line) {
  const lower = normalizeText(line);
  const words = wordsOf(lower);
  for (let i = 0; i < words.length; i++) {
    let gram = words[i];
    yield gram;
    for (let j = i + 1; j < Math.min(words.length, i + MAX_TERM_WORDS); j++) yield (gram += ` ${words[j]}`);
  }
  for (const piece of lower.split(/\s+/)) {
    const t = trimEdges(piece);
    if (t && /[@./\\_-]/.test(t)) yield t;
  }
}

export function lineHits(list, line) {
  if (!list || line.length < 3) return false;
  for (const tok of tokensOf(line)) {
    if (tok.length < 3) continue;
    let h = list.cache.get(tok);
    if (h === undefined) { h = hashToken(list.salt, tok); if (list.cache.size < 200000) list.cache.set(tok, h); }
    if (list.set.has(h)) return true;
  }
  return false;
}
