import { fakeAllowFault } from './contacts.mjs';
import { sourceFault } from './privatesources.mjs';
// The settings file's keys, checked in one place for the gate (bin/spillproof.mjs) and the session hook (src/session.mjs).
// Only the keys the README documents are allowed. Any other key (an internal option such as noRealWordlist, or a
// misspelling such as patternfile) is an error instead of a silent change to a check. privateRepos is read by the session hook only.
const CONFIG_KEYS = new Set(['allowNoWordlist', 'privateListCommand', 'patternFile', 'packageMode', 'privateRepos', 'allowedNames', 'allowedEmails', 'packageAllowDirs', 'ownRootBranches', 'publicContacts', 'fakeAllow', 'ticketTeams', 'privateRepoNames', 'privateSources']);
// Lists of strings; a packageAllowDirs entry is one folder name at the root (no slash, no wildcard).
const LIST_KEYS = ['allowedNames', 'allowedEmails', 'packageAllowDirs', 'privateRepos', 'ownRootBranches', 'publicContacts', 'ticketTeams', 'privateRepoNames'];

// The fault of a parsed settings object as one line, or null when it is sound. `label` names the file in the line.
export function settingsFault(opts, label) {
  if (!opts || typeof opts !== 'object' || Array.isArray(opts)) return `the ${label} file must hold one JSON object`;
  const unknown = Object.keys(opts).filter((k) => !CONFIG_KEYS.has(k));
  if (unknown.length) return `unknown ${label} key(s): ${unknown.join(', ')} (allowed: ${[...CONFIG_KEYS].join(', ')})`;
  for (const k of LIST_KEYS) {
    const v = opts[k];
    if (v !== undefined && (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || !x || (k === 'packageAllowDirs' && /[/*\\]/.test(x))))) {
      return `${label} key ${k} must be a list of ${k === 'packageAllowDirs' ? 'folder names' : 'strings'}`;
    }
  }
  if (opts.patternFile !== undefined && (typeof opts.patternFile !== 'string' || !opts.patternFile)) return `${label} key patternFile must be a file path`;
  for (const k of ['packageMode', 'allowNoWordlist']) if (opts[k] !== undefined && typeof opts[k] !== 'boolean') return `${label} key ${k} must be true or false`;
  if (opts.privateListCommand !== undefined && (typeof opts.privateListCommand !== 'string' || !opts.privateListCommand)) return `${label} key privateListCommand must be a command`;
  if (opts.privateSources !== undefined) {
    if (!Array.isArray(opts.privateSources)) return `${label} key privateSources must be a list of sources`;
    for (const s of opts.privateSources) { const f = sourceFault(s); if (f) return `${label} key privateSources: ${f}`; }
  }
  if (opts.fakeAllow !== undefined) { const f = fakeAllowFault(opts.fakeAllow); if (f) return `${label} key ${f}`; }
  return null;
}
