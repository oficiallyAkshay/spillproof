// `spillproof --install-hook [repo]`: writes the pre-push hook into a repository's hooks folder, with the path of this
// install's command and of the node that runs it written in. A pre-push hook that is not spillproof's is never replaced.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './selfcheck.mjs';

export const TEMPLATE = path.join(ROOT, 'hooks', 'pre-push');
const MARK = '# spillproof pre-push hook';
const POST = path.join(ROOT, 'hooks', 'post-commit');
const POST_MARK = '# spillproof post-commit hook';

// { ok, message, file? }
export function installHook(repo, { cli = path.join(ROOT, 'bin', 'spillproof.mjs'), node = process.execPath } = {}) {
  if (!fs.existsSync(repo) || !fs.statSync(repo).isDirectory()) return { ok: false, message: `no folder at ${repo}` };
  const r = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-path', 'hooks'], { cwd: path.resolve(repo), encoding: 'utf8' });
  if (r.error || r.status !== 0) return { ok: false, message: 'not a git repository: run --install-hook inside one, or name it' };
  // The paths are written inside double quotes of a shell script: a quote, a dollar sign, a backquote or a backslash would break out.
  if ([cli, node].some((p) => /["$`\\\n]/.test(p))) return { ok: false, message: 'the install path holds a quote, $, ` or \\: move the install and try again' };
  const dir = r.stdout.trim();
  const file = path.join(dir, 'pre-push');
  if (fs.existsSync(file) && !fs.readFileSync(file, 'utf8').includes(MARK)) return { ok: false, message: 'a pre-push hook that is not spillproof\'s is already there: nothing written' };
  const text = fs.readFileSync(TEMPLATE, 'utf8')
    .replace('cli="${SPILLPROOF_CLI:-}"', `cli="\${SPILLPROOF_CLI:-${cli}}"`)
    .replace('node_bin="${SPILLPROOF_NODE:-node}"', `node_bin="\${SPILLPROOF_NODE:-${node}}"`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, text, { mode: 0o755 });
  fs.chmodSync(file, 0o755);
  // The post-commit hook starts the optional reading at commit time. A post-commit hook that is not spillproof's stays; the push then reads.
  const postFile = path.join(dir, 'post-commit');
  let post = 'post-commit hook installed: new text is read at commit time when the settings name a reader';
  if (fs.existsSync(postFile) && !fs.readFileSync(postFile, 'utf8').includes(POST_MARK)) post = 'a post-commit hook that is not spillproof\'s was kept: the reading then starts at the push';
  else {
    const pt = fs.readFileSync(POST, 'utf8')
      .replace('cli="${SPILLPROOF_CLI:-}"', `cli="\${SPILLPROOF_CLI:-${cli}}"`)
      .replace('node_bin="${SPILLPROOF_NODE:-node}"', `node_bin="\${SPILLPROOF_NODE:-${node}}"`);
    fs.writeFileSync(postFile, pt, { mode: 0o755 });
    fs.chmodSync(postFile, 0o755);
  }
  return { ok: true, file, message: `pre-push hook installed: a push with a finding is refused; ${post}` };
}
