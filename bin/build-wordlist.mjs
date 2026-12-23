#!/usr/bin/env node
// Builds the private salted-hash word list from the folders you name (your own private clones). Prints ONLY counts:
// how many words it took and from how many files. Never prints or logs a word.
//
// Sources (identities, usernames, paths, repository, host and package names only):
//   - the user's global git config (name, email, user)
//   - the OS account name and home directory
//   - each folder named on the command line (or with --clone): its folder name; for a git clone, the author and committer
//     names and emails of its history, and the repository and host names of its remotes (.git/config); its package.json
//     name, when it has one
//   - the directory NAMES (readdir only) under --repos-root
// Not read: any other file contents. A name that is in none of these sources is not on the list.
//
// Ordinary English words (system dictionary or built-in list) and all-letter tokens under 5 characters
// are dropped before hashing; n-grams and tokens with digits or punctuation are kept.
//
// A settings file (--config FILE, one JSON object) may name the same sources: out, reposRoot, clones, clonesFile, extraFiles,
// exclude, dict. A named source that cannot be read stops the build, and the list is written whole (a rename) or not at all.
// With no --out, the list goes to SPILLPROOF_WORDLIST, <SPILLPROOF_HOME>/secret/wordlist.hashes, else ~/.spillproof/wordlist.hashes.
//
// usage: spillproof-wordlist [FOLDER]... [--config FILE] [--dict FILE] [--out FILE] [--repos-root DIR] [--clone DIR]... [--clones-file FILE]
//                            [--exclude word,word] [--extra-file FILE]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { parseCli, usageFail } from '../src/cli.mjs';
import { writeWordlist, readBuildSettings, normalizeText, canon, wordsOf, trimEdges, MAX_TERM_WORDS } from '../src/wordlist.mjs';
import { wordlistPath } from '../src/env.mjs';
import { loadCommon, isOrdinary } from '../src/commonwords.mjs';
import { hiddenEmail } from '../src/identity.mjs';
import { PERSONAL_DOMAINS } from '../src/content.mjs';
import { git } from '../src/files.mjs';

const USAGE = 'usage: spillproof-wordlist [FOLDER]... [--config FILE] [--dict FILE] [--out FILE] [--repos-root DIR] [--clone DIR]... [--clones-file FILE] [--exclude word,word] [--extra-file FILE] [--help]';

// Shared code hosts: their names are public, so a remote on one of them adds only its repository name.
const PUBLIC_HOSTS = new Set('github.com gitlab.com bitbucket.org codeberg.org ssh.github.com'.split(' '));

// The settings file (--config) names the sources; a flag given on the command line wins over the same key.
function loadSettings(file) {
  if (!fs.existsSync(file)) usageFail(NAME, `no settings file at ${file}`, USAGE);
  const r = readBuildSettings(file);
  if (r.error) usageFail(NAME, `${r.error} (${file})`, USAGE);
  return r.settings;
}
const NAME = 'spillproof-wordlist';
// One way to read an input path the user typed: a path that cannot be read is a usage fault, never a build error.
function readInput(what, p, fn) {
  try { return fn(p); } catch (e) {
    if (['ENOENT', 'ENOTDIR', 'EISDIR', 'EACCES'].includes(e.code)) usageFail(NAME, `the ${what} ${p} cannot be read`, USAGE);
    fail(`the ${what} ${p} cannot be read`);
  }
}
function fail(msg) { console.error(`${NAME}: ${msg}; no list written`); process.exit(1); }
// A fault in what the caller typed (no output path, a folder that is not there): the shared usage error, exit 2.

function main(flags) {
  const set = flags.config ? loadSettings(flags.config) : {};
  const opt = (n) => flags[n.slice(2)];
  const out = opt('--out') || set.out || wordlistPath();
  if (!out) usageFail(NAME, 'no output path: pass --out FILE or set SPILLPROOF_WORDLIST (or SPILLPROOF_HOME)', USAGE);
  const root = opt('--repos-root') || set.reposRoot || '';
  const exclude = new Set([...(opt('--exclude') || '').split(','), ...(set.exclude || [])].map((s) => s.trim().toLowerCase()).filter(Boolean));
  let files = 0;                   // files read, for the count line
  const read = (f) => { const t = fs.readFileSync(f, 'utf8'); files++; return t; };
  const folders = [...positionals];
  const clones = [...(flags.clone || []), ...(set.clones || [])];
  // Every source that is named must be read whole: a missing or unreadable one stops the build before anything is written,
  // so the list on disk is never a partial one.
  for (const cf of [opt('--clones-file'), set.clonesFile].filter(Boolean)) {
    const t = readInput('clones file', cf, read);
    clones.push(...t.split('\n').map((s) => s.trim()).filter(Boolean));
  }
  const raw = new Set();           // original-case strings
  const add = (s) => { if (s && typeof s === 'string' && s.trim().length >= 3) raw.add(s.trim()); };

  // global git config (parsed as text; no git call)
  try {
    const cfg = read(path.join(os.homedir(), '.gitconfig'));
    for (const l of cfg.split('\n')) { const m = /^\s*(name|email|user|username)\s*=\s*(.+?)\s*$/.exec(l); if (m) add(m[2].replace(/^"|"$/g, '')); }
  } catch { /* none */ }

  // account and paths
  add(os.userInfo().username); add(process.env.USER); add(os.homedir()); add(path.basename(os.homedir()));
  if (root) add(root);

  // repo directory names (names only)
  if (root) {
    const ents = readInput('repos root', root, (d) => fs.readdirSync(d, { withFileTypes: true }));
    for (const e of ents) if (e.isDirectory() && !e.name.startsWith('.')) add(e.name);
  }

  // A named folder: its name, its package name, and (a git clone) its history identities and remote names.
  // A --clone entry must be a git clone; a folder named on the command line may be any folder.
  const readFolder = (c, mustBeClone) => {
    let st; try { st = fs.statSync(c); } catch { usageFail(NAME, `no folder at ${c}`, USAGE); }
    if (!st.isDirectory()) usageFail(NAME, `${c} is not a folder`, USAGE);
    try { fs.readdirSync(c); } catch { usageFail(NAME, `the folder ${c} cannot be read`, USAGE); }
    add(path.basename(path.resolve(c)));
    if (fs.existsSync(path.join(c, 'package.json'))) {
      // A scoped name (@scope/name) gives the scope, the name and both together; without the @, it is not read as an email.
      try { const n = JSON.parse(read(path.join(c, 'package.json'))).name; if (typeof n === 'string') for (const part of [n.replace(/^@/, ''), ...n.replace(/^@/, '').split('/')]) add(part); } catch { fail(`the package.json in ${c} cannot be read`); }
    }
    if (!fs.existsSync(path.join(c, '.git'))) { if (mustBeClone) usageFail(NAME, `the listed clone ${c} is not a git repository`, USAGE); return; }
    const r = git(c, ['log', '--all', '--format=%an%n%ae%n%cn%n%ce']);
    if (r.status !== 0) fail(`the history of the listed clone ${c} cannot be read`);
    // A bot name (dependabot[bot]) and an email that hides the person (no-reply, example domains) are public by design.
    for (const l of new Set(r.stdout.split('\n'))) if (!/\[bot\]$/i.test(l.trim()) && !(l.includes('@') && hiddenEmail(l.trim()))) add(l);
    const cfgFile = path.join(c, '.git', 'config');
    if (fs.existsSync(cfgFile)) for (const l of read(cfgFile).split('\n')) {
      const m = /^\s*url\s*=\s*(.+?)\s*$/.exec(l); if (!m) continue;
      // scp form (user@host:org/name.git) or a URL (scheme://[user@]host[:port]/org/name.git): the host and the repository name.
      const u = /^(?:[a-z+]+:\/\/)?(?:[^@/]+@)?([^/:]+)(?::\d+)?[:/](.*?)(?:\.git)?\/?$/i.exec(m[1]);
      if (!u) continue;
      if (!PUBLIC_HOSTS.has(u[1].toLowerCase())) add(u[1]);
      add(u[2].split('/').pop());
    }
  };
  for (const c of folders) readFolder(c, false);
  for (const c of clones) readFolder(c, true);
  for (const extra of [opt('--extra-file'), ...(set.extraFiles || [])].filter(Boolean)) {
    const t = readInput('extra file', extra, read);
    // One term for each line. A comment is no private word, and a search pattern would put its plain parts on the list: name it in patternFile.
    for (const l of t.split('\n')) if (!/^\s*#|[\\()[\]{}|^$*?]/.test(l)) add(l);
  }

  const STOP = new Set(('users user home desktop documents downloads github repos repo code work main test tests data tool tools docs site app apps com org net io dev gmail googlemail outlook hotmail yahoo icloud proton protonmail me noreply localhost local example admin root file files src lib bin node npm git the and for with this that project projects mac macbook air pro private public claude anthropic bot').split(' '));
  const PUBLIC_MAIL = new Set([...PERSONAL_DOMAINS, ...'users.noreply.github.com noreply.github.com github.com'.split(' ')]);

  // A dictionary the user named must be readable; the system dictionary and the built-in list stand in only when none is named.
  const dict = opt('--dict') || set.dict || undefined;
  if (dict) readInput('dictionary', dict, read);
  const common = loadCommon(dict);   // ordinary-English filter, applied before hashing
  const tokens = new Set();
  const put = (t) => { t = trimEdges(normalizeText(t).trim()); if (t.length >= 4 && !isOrdinary(common, t) && !STOP.has(t) && !exclude.has(t) && (!/^[0-9]+$/.test(t) || t.length >= 7)) tokens.add(t); };   // all-digit tokens count only from 7 digits (a phone number)
  for (const s of raw) {
    const lower = normalizeText(s);                          // same fold as the scanner
    put(lower);                                              // whole string (email, path, name)
    const spaced = canon(s).replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2');    // camelCase -> words
    const words = wordsOf(normalizeText(spaced));
    const real = words.filter((w) => !STOP.has(w));
    if (words.length >= 2 && words.length <= MAX_TERM_WORDS && real.length) put(words.join(' '));
    if (words.length >= 2 && real.length) put(words.join(''));
    if (s.includes('@')) {
      const [local, domain] = lower.split('@');
      put(local);
      if (domain && !PUBLIC_MAIL.has(domain)) { put(domain); const stem = domain.split('.')[0]; put(stem); }
      for (const w of wordsOf(local)) put(w);
    } else for (const w of real) put(w);
    if (/^[\p{L}\p{M}\p{N}-]+(\.[\p{L}\p{M}\p{N}-]+)+$/u.test(lower) && !s.includes('/')) { put(lower.split('.')[0]); }  // domain-like
  }

  fs.mkdirSync(path.dirname(out), { recursive: true, mode: 0o700 });
  const count = writeWordlist(out, crypto.randomBytes(16).toString('hex'), tokens);
  console.log(`wordlist written: count=${count} files=${files}`);
}

const { values: flags, positionals } = parseCli('spillproof-wordlist', USAGE, { allowPositionals: true, options: { help: { type: 'boolean', short: 'h' }, config: { type: 'string' }, dict: { type: 'string' }, out: { type: 'string' }, 'repos-root': { type: 'string' }, clone: { type: 'string', multiple: true }, 'clones-file': { type: 'string' }, exclude: { type: 'string' }, 'extra-file': { type: 'string' } } });
if (flags.help) { console.log(USAGE); process.exit(0); }
try { main(flags); } catch (e) { console.error(`spillproof-wordlist failed: ${e && e.code ? e.code : 'error'}`); process.exit(1); }
