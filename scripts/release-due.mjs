// Decides if a release is due, for the `release due` job of a pull request and for the release workflow on main. One decision, one code.
//   node scripts/release-due.mjs [--ref <commit>]   prints tag=, next= and due=true|false (to $GITHUB_OUTPUT too, when it is set)
// A release is due when a file users run changed between the newest release tag and the commit (a pull request: its merge result).
// Files users run are the files the package ships and the action: bin, src, hooks, rules, policy.json, package.json (what npm shows and ships) and action.yml and action/.
// The next version is the newest release tag with its patch number raised by one; a release that holds a feature raises the middle number
// by one and sets the patch number to 0. No person raises a number.
// A feature is a commit since the newest tag that adds a file under .github/notes/ (the note of a feature) or whose message has the line `Kind: feature`.
// When the newest tag is not an ancestor of the commit, a later commit is already released or the history is another: nothing is due.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const RUN_PATHS = [/^bin\//, /^src\//, /^hooks\//, /^rules\//, /^policy\.json$/, /^action\.yml$/, /^action\//, /^package\.json$/];

export const isRunFile = (file) => RUN_PATHS.some((re) => re.test(file));

const SEMVER = /^v(\d+)\.(\d+)\.(\d+)$/;
const parts = (tag) => SEMVER.exec(tag).slice(1).map(Number);

// The newest release tag by version number, or null when none.
export function newestTag(tags) {
  const ok = tags.filter((t) => SEMVER.test(t));
  if (!ok.length) return null;
  return ok.reduce((a, b) => {
    const [x, y] = [parts(a), parts(b)];
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i] ? a : b;
    return a;
  });
}

// The newest plain x.y.z version of a list of published versions (a stage version such as 0.0.0-stage is left out), or null.
export function newestPublished(versions) {
  const tag = newestTag((versions || []).filter((v) => typeof v === 'string').map((v) => `v${v}`));
  return tag ? tag.slice(1) : null;
}

// The problem when the planned version is already on npm (a release that reached npm but made no GitHub release), else null.
// The job stops on it before any publish: the GitHub release of that version has to be made on its tag.
export function npmAhead(planned, versions) {
  const v = String(planned || '').replace(/^v/, '');
  if (!v || !(versions || []).includes(v)) return null;
  return `spillproof@${v} is already on npm but the GitHub release v${v} is missing, so Shipsheet, which counts from the newest GitHub release, plans ${v} again. Make the GitHub release v${v} on the existing tag (the commit that npm ${v} was built from; do not move the tag), then run again. Nothing was published.`;
}

export const nextTag = (tag, feature = false) => {
  const [a, b, c] = tag ? parts(tag) : [0, 0, 0];
  return feature ? `v${a}.${b + 1}.0` : `v${a}.${b}.${c + 1}`;
};

export const isNoteFile = (file) => /^\.github\/notes\/./.test(file);
export const hasFeatureLine = (message) => /^Kind:[ \t]*feature[ \t]*$/im.test(message || '');

// changed: the files that differ between the newest tag and the commit; tagIsAncestor: the tag is an ancestor of the commit.
// added: the files the commits since the tag added; messages: the messages of those commits.
export function decide({ tags, changed, tagIsAncestor, added = [], messages = [] }) {
  const tag = newestTag(tags);
  const next = nextTag(tag, added.some(isNoteFile) || messages.some(hasFeatureLine));
  if (!tag) return { tag: '', next, due: changed.some(isRunFile) };
  if (!tagIsAncestor) return { tag, next, due: false };
  return { tag, next, due: changed.some(isRunFile) };
}

function git(args) {
  const r = spawnSync('git', args, { encoding: 'utf8' });
  return { status: r.status, out: r.stdout || '' };
}

export function decideHere(ref = 'HEAD') {
  const tags = git(['tag', '--list', 'v*']).out.split('\n').filter(Boolean);
  const tag = newestTag(tags);
  if (!tag) return decide({ tags, changed: git(['ls-tree', '-r', '--name-only', ref]).out.split('\n').filter(Boolean), tagIsAncestor: true });
  const tagIsAncestor = git(['merge-base', '--is-ancestor', `refs/tags/${tag}`, ref]).status === 0;
  const lines = (out) => out.split('\n').filter(Boolean);
  const changed = tagIsAncestor ? lines(git(['diff', '--name-only', `refs/tags/${tag}`, ref]).out) : [];
  const range = `refs/tags/${tag}..${ref}`;
  const added = tagIsAncestor ? lines(git(['log', '--diff-filter=A', '--name-only', '--format=', range]).out) : [];
  const messages = tagIsAncestor ? git(['log', '--format=%B%x00', range]).out.split('\0') : [];
  return decide({ tags, changed, tagIsAncestor, added, messages });
}

if (process.argv[1] && process.argv[2] === '--check-npm' && import.meta.url === new URL(`file://${fs.realpathSync(process.argv[1])}`).href) {
  // node scripts/release-due.mjs --check-npm <planned version> <package name>
  const r = spawnSync('npm', ['view', process.argv[4] || 'spillproof', 'versions', '--json'], { encoding: 'utf8' });
  let list = [];
  try { list = JSON.parse(r.stdout || '[]'); } catch { list = []; }
  const msg = npmAhead(process.argv[3], Array.isArray(list) ? list : [list]);
  if (msg) { console.error(`::error::${msg}`); process.exit(1); }
} else if (process.argv[1] && import.meta.url === new URL(`file://${fs.realpathSync(process.argv[1])}`).href) {
  const i = process.argv.indexOf('--ref');
  const r = decideHere(i > 0 ? process.argv[i + 1] : 'HEAD');
  const lines = `tag=${r.tag}\nnext=${r.next}\ndue=${r.due}\n`;
  process.stdout.write(lines);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, lines);
}
