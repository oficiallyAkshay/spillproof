// File allowlist: code, tests, README, LICENSE, CONTRIBUTING, AGENTS.md, docs, CI config only.
import fs from 'node:fs';
import path from 'node:path';
import { pathAllowed } from './policy.mjs';

const CODE = 'js mjs cjs ts tsx jsx mts cts json jsonc py sh bash zsh go rs rb java kt swift c h cc cpp hpp css scss html htm vue svelte php lua pl ex exs'.split(' ');
const DOCS = 'md mdx txt rst adoc'.split(' ');
const CONF = 'yml yaml toml'.split(' ');
const IMG = 'png jpg jpeg gif svg webp'.split(' ');
const ALLOWED_EXT = new Set([...CODE, ...DOCS, ...CONF, ...IMG]);
const SECRET_EXT = new Set('pem key p12 pfx crt cer der jks keystore kdbx env pub asc gpg ppk'.split(' '));
const NAMED = /^(README|LICENSE|LICENCE|COPYING|NOTICE|CONTRIBUTING|CODE_OF_CONDUCT|SECURITY|CHANGELOG|AGENTS)(\.[A-Za-z0-9]+)?$/;
const ALLOWED_NAMES = new Set(['Makefile', 'Dockerfile', 'package-lock.json', '.gitlab-ci.yml', '.travis.yml', '.jscpd.json']);
const ALLOWED_DOTDIRS = new Set(['.github', '.circleci']);
const OTHER_LOCKS = new Set(['yarn.lock', 'pnpm-lock.yaml', 'Pipfile.lock', 'poetry.lock', 'Gemfile.lock', 'Cargo.lock', 'composer.lock', 'go.sum', 'bun.lockb', 'bun.lock', 'uv.lock', 'mix.lock', 'Podfile.lock', 'pubspec.lock', 'packages.lock.json']);
export const DEFAULT_DENY_DIRS = ['private', 'secret', 'secrets', 'client', 'clients', 'customer', 'customers', 'personal', 'dump', 'dumps', 'backup', 'backups', 'tmp', 'node_modules'];

// Returns a rule id for a disallowed path, or null. `dir` lets extensionless scripts (shebang) pass.
// `head` (first bytes of the file, as a string) stands in for reading `dir`, for a file that is only in history.
export function checkPath(rel, { dir, head, denyDirs = DEFAULT_DENY_DIRS, policy = null } = {}) {
  const r = checkPathBase(rel, { dir, head, denyDirs });
  return r && pathAllowed(policy, rel, r) ? null : r;
}

function checkPathBase(rel, { dir, head, denyDirs }) {
  const segs = rel.split('/').filter(Boolean);
  const name = segs[segs.length - 1] || '';
  const deny = new Set(denyDirs.map((d) => d.toLowerCase()));
  for (const s of segs.slice(0, -1)) {
    if (deny.has(s.toLowerCase())) return 'disallowed-dir';
    if (s.startsWith('.') && !ALLOWED_DOTDIRS.has(s)) return 'disallowed-dir';
  }
  if (rel.endsWith('/')) return deny.has(name.toLowerCase()) ? 'disallowed-dir' : null;
  if (OTHER_LOCKS.has(name) || /\.lock$/.test(name)) return 'other-lockfile';
  if (name === '.env' || name.startsWith('.env.') || /\.env$/.test(name)) return 'secret-file';
  const ext = path.extname(name).slice(1).toLowerCase();
  if (SECRET_EXT.has(ext) || /^id_(rsa|dsa|ecdsa|ed25519)/.test(name) || name === '.npmrc' || name === '.netrc') return 'secret-file';
  if (ALLOWED_NAMES.has(name) || NAMED.test(name)) return null;
  if (name.startsWith('.')) return 'disallowed-file';
  if (ALLOWED_EXT.has(ext)) return null;
  if (!ext && head !== undefined) return head.startsWith('#!') ? null : 'disallowed-file';
  if (!ext && dir) {
    try { const fd = fs.openSync(path.join(dir, rel), 'r'); const b = Buffer.alloc(2); fs.readSync(fd, b, 0, 2, 0); fs.closeSync(fd); if (b.toString() === '#!') return null; } catch { /* fallthrough */ }
  }
  return 'disallowed-file';
}

export const IMAGE_EXT = new Set(IMG);
