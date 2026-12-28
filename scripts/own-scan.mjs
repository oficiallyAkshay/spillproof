// The own scan of each release: when the newest release tag has no own-scan record with its version, run one history audit of that tag's commit
// (on the machine that holds the private list) and record it. A record of an older version never counts as clean.
import { spawnSync } from 'node:child_process';

const SHA = /^[0-9a-f]{40}$/;
const gh = (args) => {
  const r = spawnSync('gh', args, { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 120000 });
  if (r.status !== 0) throw new Error(`gh ${args[0]} failed`);
  return r.stdout;
};

// The newest release tag and its commit.
export function newestTag(repo, run = gh) {
  const tag = run(['api', `repos/${repo}/releases/latest`, '--jq', '.tag_name']).trim();
  const sha = run(['api', `repos/${repo}/commits/${tag}`, '--jq', '.sha']).trim();
  if (!tag || !SHA.test(sha)) throw new Error('the newest release tag could not be read');
  return { tag, sha };
}

// A record counts as clean only for the newest release tag, with no find and nothing unread.
export function recordClean(record, newest) {
  return Boolean(record) && record.version === newest && record.finds === 0 && record.unread === 0;
}

// Starts one audit for a tag with no record of its version, and none for a tag that has one. Returns 'scanned' | 'present'.
export function scanNewest(repo, { read, audit, record, run = gh }) {
  const { tag, sha } = newestTag(repo, run);
  if (read() && read().version === tag) return 'present';
  const res = audit(sha);
  record({ version: tag, finds: res.finds, unread: res.unread });
  return 'scanned';
}
