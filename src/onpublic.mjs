// The scan that runs just after a repository goes public (GitHub's `public` event), and the way back to private.
// GitHub cannot stop or ask before the switch, so this reads the whole repository at once with the general rules.
// Without an admin token it only reports. With one, a sure find (a rule tagged "sure", or a rule the rules file does not
// list, such as a private word or path rule) makes the repository private at once; a doubtful find only reports, since the
// way back has a cost (GitHub removes stars and watchers and splits off forks). It prints rules and counts, never found text.
import { spawnSync } from 'node:child_process';
import { auditLines } from './audit.mjs';
import { splitFindings } from './packs.mjs';

// The one token of the switch: held by the caller, handed to one `gh` call and nothing else.
export function adminGh(token, env = process.env) {
  const e = { PATH: env.PATH, HOME: env.HOME, GH_TOKEN: token };
  return (args) => { const r = spawnSync('gh', args, { env: e, encoding: 'utf8', timeout: 120000 }); return { status: r.error ? 127 : r.status, stdout: r.stdout || '', stderr: r.stderr || '' }; };
}

const span = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 120 ? `${s} seconds` : s < 7200 ? `${Math.round(s / 60)} minutes` : `${Math.round(s / 3600)} hours`;
};

// -> { code, lines, madePrivate, sure, doubtful }. `audit` and `setPrivate` are injected so a test needs no network.
//   code: 0 clean, 1 finds (a failed run), 2 a part could not be read.
export function onPublic({ target, audit, setPrivate, hasToken, publicAt, now = Date.now() }) {
  const res = audit(target);
  const sureFinds = []; const doubtful = [];
  for (const f of res.findings) (splitFindings([{ rule: f.rule }]).stop.length ? sureFinds : doubtful).push(f);
  const count = (l) => l.reduce((s, f) => s + f.count, 0);
  const lines = [...auditLines(res)];
  const since = Number.isFinite(Date.parse(publicAt)) ? Date.parse(publicAt) : now;
  let madePrivate = false;
  if (res.pass) {
    lines.push(`spillproof: ${target} is public and the scan found nothing; it stays public`);
    return { code: 0, lines, madePrivate, sure: 0, doubtful: 0 };
  }
  lines.push(`spillproof: sure finds ${count(sureFinds)}, doubtful finds ${count(doubtful)}, parts not read ${res.unreadable.length}`);
  lines.push('spillproof: text may have been copied while the repository was public: change every key found, whatever happens to the repository');
  if (sureFinds.length && !hasToken) lines.push('spillproof: no admin token is set, so the repository stays public: report only. Make it private yourself');
  else if (sureFinds.length) {
    const r = setPrivate();
    if (r.ok) { madePrivate = true; lines.push(`spillproof: the repository is private again after ${span(now - since)} public (public since ${new Date(since).toISOString()}, made private ${new Date(now).toISOString()})`); }
    else lines.push(`spillproof: the repository could NOT be made private (${r.why}). Make it private yourself now`);
  } else if (doubtful.length) lines.push('spillproof: only doubtful finds, so the repository stays public: look at them and decide');
  return { code: res.findings.length ? 1 : 2, lines, madePrivate, sure: count(sureFinds), doubtful: count(doubtful) };
}

// The visibility switch and its read back: one PATCH, then the repository must answer private.
export function makePrivate(gh, full) {
  const p = gh(['api', '-X', 'PATCH', `repos/${full}`, '-f', 'visibility=private']);
  if (p.status !== 0) return { ok: false, why: `GitHub refused: ${String(p.stderr).split('\n')[0].slice(0, 120) || 'no answer'}` };
  const g = gh(['api', `repos/${full}`, '--jq', '.private']);
  return g.status === 0 && g.stdout.trim() === 'true' ? { ok: true } : { ok: false, why: 'the repository did not read back as private' };
}
