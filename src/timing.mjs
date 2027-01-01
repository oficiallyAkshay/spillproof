// The time of each part of a check, in milliseconds: only numbers, never a word or a file name. The activity record holds them as `parts`.
// list: the read of the private list from GitHub. remote: the questions to the remote. read: reading the changes. gitleaks: the key scan.
// retryMs and tries: the extra calls to GitHub after the first one failed, and the time they took. waits: calls that ran out of time.
// texts: gitleaks on messages, names and merge lines. scan: gitleaks on the new commits. Both are inside gitleaks. starts: how many times gitleaks started. commits: how many new commits were read.
const PART_KEYS = ['list', 'remote', 'read', 'gitleaks', 'texts', 'scan', 'starts', 'commits', 'retryMs', 'tries', 'waits'];
export const cleanParts = (p) => {
  if (!p || typeof p !== 'object') return undefined;
  const out = {};
  for (const k of PART_KEYS) if (Number.isFinite(p[k]) && p[k] >= 0) out[k] = Math.round(p[k]);
  return Object.keys(out).length ? out : undefined;
};
// The time a function takes, added to a running sum under `name` of `into`.
export const timed = (into, name, fn) => { const t = Date.now(); try { return fn(); } finally { into[name] = (into[name] || 0) + (Date.now() - t); } };
