// Identity check over full history: author, committer and Co-Authored-By trailers.
import { git } from './files.mjs';

// With no allowed set configured, an identity passes when its email hides the person: a GitHub no-reply address,
// a no-reply mailbox, or a reserved example domain (example.*, .example, .invalid, .test, .localhost). The name is
// then not checked. With allowedNames set, every name must be in it; with allowedEmails set, every email must be in it.
export function hiddenEmail(email) {
  const [local, domain] = String(email).toLowerCase().split(/@(?=[^@]*$)/);
  if (!domain) return false;
  if (domain === 'users.noreply.github.com' || domain === 'noreply.github.com') return true;
  if (/^(?:no-?reply|do-?not-?reply)$/.test(local)) return true;
  return /^example\.(?:com|org|net)$/.test(domain) || /\.(?:example|invalid|test|localhost)$/.test(domain) || ['example', 'invalid', 'test', 'localhost'].includes(domain);
}

// A history read that fails is a finding, never a skip; `file` names the read that failed.
// GitHub's own accounts name no person: its web committer (noreply@github.com) and the no-reply address of a bot (`<id>+<name>[bot]@users.noreply.github.com`).
// They pass even when allowedNames or allowedEmails are set; a person's no-reply address (no `[bot]`) is still checked.
export function githubSystem(email) {
  const e = String(email).toLowerCase();
  return e === 'noreply@github.com' || /^(?:\d+\+)?[a-z0-9._-]+\[bot\]@users\.noreply\.github\.com$/.test(e);
}

export const unreadable = (file) => ({ rule: 'history-unreadable', file, line: 0 });

// Every commit in history, read NUL-separated (a message cannot hold NUL). The four identity fields are
// commit header lines, so none holds a newline. null when the log cannot be read; [] for a repository with no commits.
export function readCommits(dir, revs = ['--all']) {
  const r = git(dir, ['log', ...revs, '-z', '--format=%H%n%an%n%ae%n%cn%n%ce%n%B']);
  if (r.error || r.status !== 0) return null;
  const out = [];
  for (const rec of r.stdout.split('\0')) {
    const f = rec.split('\n');
    if (f.length < 6 || !f[0].trim()) continue;
    out.push({ sha: f[0].trim(), an: f[1], ae: f[2], cn: f[3], ce: f[4], body: f.slice(5).join('\n') });
  }
  return out;
}

// Every annotated tag under refs/tags (lightweight tags have no tag object and are skipped).
// A tag list or tag object that cannot be read comes back as { oid, unreadable: true } (oid null for the list).
export function tagObjects(dir) {
  const refs = git(dir, ['for-each-ref', '--format=%(objecttype) %(objectname)', 'refs/tags']);
  if (refs.error || refs.status !== 0) return [{ oid: null, unreadable: true, tagger: null, message: '' }];
  const out = [];
  const seen = new Set();
  for (const row of refs.stdout.split('\n')) readTagChain(dir, /^tag ([0-9a-f]+)$/.exec(row)?.[1], seen, out);
  return out;
}

// One annotated tag and the tag objects it points through (a tag of a tag is pushed with the outer tag), added to `out`.
export function readTagChain(dir, first, seen = new Set(), out = []) {
  let oid = first;
  while (oid && !seen.has(oid)) {
    seen.add(oid);
    const r = git(dir, ['cat-file', 'tag', oid]);
    if (r.error || r.status !== 0) { out.push({ oid, unreadable: true, tagger: null, message: '' }); break; }
    const cut = r.stdout.indexOf('\n\n');
    const head = cut < 0 ? r.stdout : r.stdout.slice(0, cut);
    const tagger = /^tagger (.*) <([^>]*)>/m.exec(head);
    out.push({ oid, tagger: tagger ? { name: tagger[1], email: tagger[2] } : null, message: cut < 0 ? '' : r.stdout.slice(cut + 2) });
    oid = /^type tag$/m.test(head) ? /^object ([0-9a-f]+)$/m.exec(head)?.[1] : null;
  }
  return out;
}

// `commits` and `tags` take what a caller already read (readCommits, tagObjects), so the log and the tags are read once.
export function checkIdentities(dir, { names = [], emails = [], skipCommits = new Set(), commits = readCommits(dir), tags = tagObjects(dir) } = {}) {
  const okN = new Set((names || []).map((s) => s.toLowerCase()));
  const okE = new Set((emails || []).map((s) => s.toLowerCase()));
  const ok = (name, email) => githubSystem(email) || (okN.size ? okN.has(name.toLowerCase()) : true) && (okE.size ? okE.has(email.toLowerCase()) : hiddenEmail(email));
  const findings = [];
  if (!commits) findings.push(unreadable('identity-log'));
  for (const { sha, an, ae, cn, ce, body } of commits || []) {
    if (skipCommits.has(sha)) continue;
    const bad = !ok(an, ae) || !ok(cn, ce);
    let badTrailer = false;
    for (const m of body.matchAll(/^co-authored-by:\s*(.*?)\s*<([^>]*)>/gim)) if (!ok(m[1], m[2])) badTrailer = true;
    if (bad) findings.push({ rule: 'identity', file: `commit:${sha.slice(0, 8)}`, line: 0 });
    if (badTrailer) findings.push({ rule: 'identity-trailer', file: `commit:${sha.slice(0, 8)}`, line: 0 });
  }
  for (const t of tags) {
    if (t.unreadable) findings.push(unreadable(t.oid ? `tag:${t.oid.slice(0, 8)}` : 'tags'));
    if (t.tagger && !ok(t.tagger.name, t.tagger.email)) findings.push({ rule: 'identity', file: `tag:${t.oid.slice(0, 8)}`, line: 0 });
  }
  return { findings };
}
