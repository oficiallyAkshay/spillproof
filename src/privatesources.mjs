// The places the private list can live, one small reader each (the owner's command is the fifth, never saved as a source object). Every reader answers { lines } (entries, held in memory) or
// { fault } (one line that names the source and never an entry). A source is saved in the settings file of this machine as one object:
//   { type: 'file', path }                       text file, one entry on each line
//   { type: 'envfile', path, name }              env file, one variable, entries split by commas or lines
//   { type: 'repo', repo: 'owner/name', path }   file of a private GitHub repository, read through the user's own gh program
//   { type: '1password', ref: 'op://vault/item/field' }  one field of one item, read through the user's own op program
// Nothing read over the network is written to disk.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ghRunner, inspectRepo } from './configrepo.mjs';
import { limitMs, LIST_WAIT_MS } from './env.mjs';

const listWait = () => limitMs('SPILLPROOF_LIST_TIMEOUT_MS', LIST_WAIT_MS);

// { lines } or { fault }. The command answers with the list on standard output; no answer, a failed command or an empty list is a fault.
export function readPrivateList(command, env = process.env, timeout = listWait()) {
  if (!command || typeof command !== 'string') return { fault: 'no command is set that gives the private list: set SPILLPROOF_PRIVATE_LIST_COMMAND' };
  const r = spawnSync('/bin/sh', ['-c', command], { env, encoding: 'utf8', timeout, maxBuffer: 1 << 24, stdio: ['ignore', 'pipe', 'ignore'] });
  if (r.error || r.status !== 0) return { fault: 'the command that gives the private list did not answer: fix it, then run again' };
  const lines = splitLines(r.stdout);
  if (!lines.length) return { fault: 'the command that gives the private list answered with no entry: fix it, then run again' };
  return { lines };
}

const SOURCE_TYPES = ['file', 'envfile', 'repo', '1password'];
const clean = (items) => items.map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const splitLines = (t) => clean(String(t).split('\n'));

const sourceLabel = (s) => (s.type === 'file' ? `text file ${s.path}`
  : s.type === 'envfile' ? `env file ${s.path} (${s.name})`
    : s.type === 'repo' ? `private repository ${s.repo} (${s.path})`
      : s.type === '1password' ? `1Password field ${s.ref}` : 'unknown source');

// The fault of a source object as a sentence, or null.
export function sourceFault(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s) || !SOURCE_TYPES.includes(s.type)) return `a source must be an object with a type of ${SOURCE_TYPES.join(', ')}`;
  const need = { file: ['path'], envfile: ['path', 'name'], repo: ['repo', 'path'], '1password': ['ref'] }[s.type];
  for (const k of need) if (typeof s[k] !== 'string' || !s[k]) return `a ${s.type} source needs ${need.join(' and ')}`;
  if (s.type === 'repo' && !/^[\w.-]+\/[\w.-]+$/.test(s.repo)) return 'a repo source names the repository as owner/name';
  if (s.type === 'envfile' && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(s.name)) return 'an envfile source names one variable';
  if (s.type === '1password' && !/^op:\/\//.test(s.ref)) return 'a 1password source gives an op:// reference';
  return null;
}

// `file:<path>`, `env:<path>#<NAME>`, `repo:<owner/name>:<path>`, `op:<op://reference>` -> a source object, or { fault }.
export function parseSourceSpec(spec) {
  const t = String(spec || '');
  let s = null;
  if (t.startsWith('file:')) s = { type: 'file', path: t.slice(5) };
  else if (t.startsWith('env:')) { const i = t.lastIndexOf('#'); s = i > 4 ? { type: 'envfile', path: t.slice(4, i), name: t.slice(i + 1) } : null; }
  else if (t.startsWith('repo:')) { const m = /^repo:([^:]+):(.+)$/.exec(t); s = m ? { type: 'repo', repo: m[1], path: m[2] } : null; }
  else if (t.startsWith('op:')) s = { type: '1password', ref: t.slice(3) };
  const f = s ? sourceFault(s) : 'a source is file:<path>, env:<path>#<NAME>, repo:<owner/name>:<path> or op:<op://vault/item/field>';
  return f ? { fault: f } : { source: s };
}

const readers = {
  file: (s) => { try { return splitLines(fs.readFileSync(s.path, 'utf8')); } catch { return null; } },
  envfile: (s) => {
    let text; try { text = fs.readFileSync(s.path, 'utf8'); } catch { return null; }
    const re = new RegExp(`^\\s*(?:export\\s+)?${s.name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\n]*))$`, 'm');
    const m = re.exec(text);
    if (m) return clean((m[1] ?? m[2] ?? m[3]).split(/[,\n]/));
    return null;
  },
  repo: (s, env) => {
    const gh = ghRunner(env);
    if (inspectRepo(gh, s.repo) !== 'private') return null; // a public or missing repository is never read
    const r = gh(['api', `repos/${s.repo}/contents/${s.path}`, '-H', 'Accept: application/vnd.github.raw']);
    return r.status === 0 ? splitLines(r.stdout) : null;
  },
  '1password': (s, env, timeout) => {
    const keep = ['PATH', 'HOME', 'OP_SERVICE_ACCOUNT_TOKEN', 'OP_CONNECT_HOST', 'OP_CONNECT_TOKEN', 'OP_ACCOUNT', 'XDG_CONFIG_HOME'];
    const e = Object.fromEntries(keep.filter((k) => env[k] !== undefined).map((k) => [k, env[k]]));
    const r = spawnSync('op', ['read', '--no-newline', s.ref], { env: e, encoding: 'utf8', timeout, maxBuffer: 1 << 24, stdio: ['ignore', 'pipe', 'ignore'] });
    return r.error || r.status !== 0 ? null : splitLines(r.stdout);
  },
};

// One source -> { lines } or { fault }. No answer and an empty list are faults that name the source.
function readSource(s, env = process.env, timeout = listWait()) {
  const bad = sourceFault(s);
  if (bad) return { fault: `a private list source is not valid (${bad}): fix the settings file` };
  const lines = readers[s.type](s, env, timeout);
  if (lines === null) return { fault: `the private list source "${sourceLabel(s)}" cannot be read: fix it, then run again` };
  if (!lines.length) return { fault: `the private list source "${sourceLabel(s)}" is empty: fix it, then run again` };
  return { lines };
}

// Several sources are joined: the first fault stops all of them. The owner's command is one of them, as { type: 'command', command }.
export function readSources(sources, env = process.env, timeout = listWait()) {
  const all = [];
  for (const s of sources) { const r = s.type === 'command' ? readPrivateList(s.command, env, timeout) : readSource(s, env, timeout); if (r.fault) return r; all.push(...r.lines); }
  return { lines: [...new Set(all)] };
}

// A list file inside the repository whose commits are about to be pushed is refused: it would carry the list to the remote.
// Only a file the repository tracks counts; a file the repository ignores or does not hold is not pushed.
export function sourceInRepo(sources, dir) {
  for (const s of sources) {
    if (s.type !== 'file' && s.type !== 'envfile') continue;
    const abs = path.resolve(s.path);
    let real; try { real = fs.realpathSync(abs); } catch { real = abs; }
    const root = (() => { try { return fs.realpathSync(dir); } catch { return path.resolve(dir); } })();
    if (!real.startsWith(root + path.sep)) continue;
    const r = spawnSync('git', ['-C', root, 'ls-files', '--error-unmatch', '--', path.relative(root, real)], { stdio: 'ignore' });
    if (r.status === 0) return `the private list source "${sourceLabel(s)}" is a file inside the repository being pushed: move it out of the repository`;
  }
  return null;
}
