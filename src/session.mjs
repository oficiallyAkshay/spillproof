// The session hook: a Claude Code PreToolUse hook that refuses a tool call when the text it would publish holds private text.
// Publishing calls: `git push`, a `gh` command that writes (pr, issue, release, gist, repo, api, ...), and a write tool of a
// GitHub MCP server. Every other call passes with no output. The text is screened with the gate's text rules and the private
// word list (src/diffscan.mjs). A missing or unreadable list, settings file or commit range refuses the call (fail closed).
// A target repository the settings file names in `privateRepos` is not screened. The reason names rule, place and line, never the text.
import fs from 'node:fs';
import path from 'node:path';
import { git } from './files.mjs';
import { loadScreen, scanText, scanDiff, addedTexts } from './diffscan.mjs';
import { settingsFault } from './settings.mjs';
import { textFindings } from './gitleaks.mjs';
import { readConfigured, privateToml } from './privaterules.mjs';

const SEPARATORS = new Set([';', '|', '&', '\n', '(', ')', '`']);
// Wrapper commands, each with the options that take a value; the wrapped command follows the options.
const PREFIXES = { env: ['-u', '-C'], command: [], exec: ['-a'], nohup: [], time: ['-f', '-o'], sudo: ['-u', '-g', '-h', '-p', '-C', '-D', '-R', '-T', '-U', '-r', '-t'], doas: ['-u', '-C'], xargs: ['-I', '-n', '-P', '-d', '-L', '-s', '-E', '-a'], nice: ['-n'], timeout: ['-k', '-s', '--kill-after', '--signal'], setsid: [], stdbuf: ['-i', '-o', '-e'], ionice: ['-c', '-n', '-p', '-P', '-u'] };
const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'ash', 'hush', 'mksh', 'yash', 'fish', 'csh', 'tcsh']);
// Commands that only print or read their words: a `git push` among their words is text, not a call.
const INERT = new Set(['echo', 'printf', 'cat', 'grep', 'egrep', 'fgrep', 'rg', 'ls', 'man', 'which', 'type', 'head', 'tail', 'less', 'wc', 'sed', 'awk', 'diff', 'test', '[', 'true', 'false', 'cd', 'export', 'alias', 'read', 'tee']);
const quote = (w) => `'${String(w).replace(/'/g, `'\\''`)}'`;
// Shell keywords that come before the command they run: `if true; then git push; fi`.
const KEYWORDS = new Set(['then', 'do', 'else', 'elif', 'if', 'while', 'until', '!', '{']);
const GH_WRITES = new Set(['pr', 'issue', 'release', 'gist', 'repo', 'api', 'discussion', 'label', 'secret', 'variable', 'workflow', 'ruleset']);
const GH_READS = new Set(['view', 'list', 'status', 'diff', 'checks', 'checkout', 'clone', 'download', 'watch']);
const MAX_SHOWN = 5;

// A command line as simple commands, each a list of words. Quotes and backslashes are read as the shell reads them;
// an open quote runs to the end of the line, so its words are still screened.
export function splitCommands(text) {
  const out = []; let words = []; let word = null;
  const endWord = () => { if (word !== null) words.push(word); word = null; };
  const endCommand = () => { endWord(); if (words.length) out.push(words); words = []; };
  const s = String(text ?? '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "'") { const e = s.indexOf("'", i + 1); word = (word ?? '') + s.slice(i + 1, e < 0 ? s.length : e); i = e < 0 ? s.length : e; }
    else if (c === '"') {
      let body = '';
      for (i++; i < s.length && s[i] !== '"'; i++) {
        if (s[i] === '\\' && '$`"\\'.includes(s[i + 1] ?? '')) { body += s[++i]; continue; }
        // A `$(...)` or backtick substitution inside double quotes runs a command line of its own.
        if (s[i] === '$' && s[i + 1] === '(') {
          let depth = 0; let j = i + 1;
          for (; j < s.length; j++) { if (s[j] === '(') depth++; else if (s[j] === ')' && --depth === 0) break; }
          out.push(...splitCommands(s.slice(i + 2, j)));
        } else if (s[i] === '`') {
          let j = i + 1;
          while (j < s.length && s[j] !== '`') j += s[j] === '\\' ? 2 : 1;
          out.push(...splitCommands(s.slice(i + 1, j).replace(/\\([`$\\])/g, '$1')));
        }
        body += s[i];
      }
      word = (word ?? '') + body;
    } else if (c === '\\' && i + 1 < s.length) { if (s[i + 1] !== '\n') word = (word ?? '') + s[i + 1]; i++; }
    else if (SEPARATORS.has(c)) endCommand();
    else if (/\s/.test(c)) endWord();
    else word = (word ?? '') + c;
  }
  endCommand();
  return out;
}

// owner/name from a GitHub URL or an `owner/name` argument; null when it cannot be told.
function repoOf(s) {
  const m = /(?:^|[:/])([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/.exec(String(s ?? '').trim());
  return m ? `${m[1]}/${m[2]}`.toLowerCase() : null;
}

const value = (words, i, names) => {
  const w = words[i];
  for (const n of names) { if (w === n) return [words[i + 1], 2]; if (n.startsWith('--') && w.startsWith(`${n}=`)) return [w.slice(n.length + 1), 1]; }
  return null;
};

// `gh api` flags that take a value in the next word (a `--flag=value` or a glued short value carries its own).
const API_VALUE_FLAGS = new Set(['-X', '--method', '-H', '--header', '-f', '-F', '--field', '--raw-field', '--input', '-q', '--jq', '-t', '--template', '--hostname', '--cache', '-p', '--preview']);
function apiEndpoint(args) {
  for (let i = 0; i < args.length; i++) {
    const w = args[i];
    if (API_VALUE_FLAGS.has(w)) { i++; continue; }
    if (w.startsWith('-')) continue;
    return w;
  }
  return null;
}

// The publishing calls of one Bash command line: [{ kind: 'push', dir, remote, refs } | { kind: 'gh', dir, repo, files }].
export function publishingCalls(command, cwd) {
  const calls = [];
  for (let words of splitCommands(command)) {
    const env = {};
    for (;;) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s.exec(words[0] ?? '');
      const wrap = path.basename(words[0] ?? '');
      if (m) { env[m[1]] = m[2]; words = words.slice(1); continue; }
      if (KEYWORDS.has(words[0])) { words = words.slice(1); continue; }
      if (wrap === 'busybox') { words = words.slice(1); continue; }   // transparent: the applet is parsed as the command
      if (!Object.hasOwn(PREFIXES, wrap)) break;
      words = words.slice(1);
      let split = null;
      while (words[0]?.startsWith('-')) {
        const w = words[0];
        // `env -S 'git push'`: the argument is a command line.
        if (wrap === 'env' && (w === '-S' || w === '--split-string')) { split = words[1] ?? ''; words = words.slice(2); break; }
        if (wrap === 'env' && /^(-S|--split-string=)./.test(w)) { split = w.replace(/^(-S|--split-string=)/, ''); words = words.slice(1); break; }
        words = words.slice(PREFIXES[wrap].includes(w) ? 2 : 1); if (w === '--') break;
      }
      if (split !== null) { calls.push(...publishingCalls([split, ...words].join(' '), cwd)); words = []; break; }
      if (wrap === 'timeout') words = words.slice(1);   // the duration
    }
    const tool = path.basename(words[0] ?? '');
    if (SHELLS.has(tool) || tool === 'eval') {
      // `bash -c 'git push'` and `eval git push`: the string they run is read as a command line of its own.
      const c = tool === 'eval' ? 0 : words.findIndex((w, k) => k > 0 && /^-[A-Za-z]*c[A-Za-z]*$/.test(w));
      if (c >= 0) calls.push(...publishingCalls(tool === 'eval' ? words.slice(1).join(' ') : words[c + 1] ?? '', cwd));
    } else if (tool === 'git') {
      let dir = cwd; let i = 1;
      while (i < words.length && words[i].startsWith('-')) {
        if (words[i] === '-C') { dir = path.resolve(dir, words[i + 1] ?? ''); i += 2; } else if (words[i] === '-c') i += 2; else i++;
      }
      if (words[i] === 'commit') {
        // A commit message is published by the push that follows: its text is screened here, where a push screen reads only the added lines.
        const msgs = []; const files = [];
        for (let j = i + 1; j < words.length; j++) {
          const w = words[j];
          if (w === '--') break;
          if (w.startsWith('--')) {
            const v = value(words, j, ['--message']); if (v) { msgs.push(v[0] ?? ''); j += v[1] - 1; continue; }
            const f = value(words, j, ['--file']); if (f) { files.push(f[0] ?? '-'); j += f[1] - 1; }
            continue;
          }
          if (!w.startsWith('-')) continue;
          // A cluster of short flags (`-am x`, `-qm"x"`, `-aFfile`): the first flag that takes a value takes the rest of the word, else the next word.
          for (let k = 1; k < w.length; k++) {
            if ('mFcCt'.includes(w[k])) {
              const rest = w.slice(k + 1); const v = rest || words[j + 1] || (w[k] === 'F' ? '-' : ''); if (!rest) j++;
              if (w[k] === 'm') msgs.push(v); else if (w[k] === 'F') files.push(v);
              break;
            }
          }
        }
        if (msgs.length || files.length) calls.push({ kind: 'commit', dir, repo: null, files, messages: msgs });
        continue;
      }
      if (words[i] !== 'push') continue;
      const args = []; let repo = null; const all = [];
      for (let j = i + 1; j < words.length; j++) {
        const v = value(words, j, ['--repo', '-o', '--push-option', '--receive-pack', '--exec']);
        if (v) { if (words[j].startsWith('--repo')) repo = v[0]; j += v[1] - 1; continue; }
        if (!words[j].startsWith('-')) args.push(words[j]);
        else if (['--all', '--branches', '--mirror', '--tags', '--delete', '-d'].includes(words[j])) all.push(words[j]);
      }
      // --all sends every branch, --mirror every ref, --tags every tag; --delete sends no commit.
      calls.push({ kind: 'push', dir, remote: repo ?? args[0] ?? null, refs: args.slice(repo ? 0 : 1), all });
    } else if (tool !== 'gh' && tool && !INERT.has(tool)) {
      // Any other leading command is transparent: `flock f git push`, `watch 'git push'`, `su -c 'git push'`, `find . -exec git push {} \;`.
      const k = words.findIndex((w, n) => n > 0 && ['git', 'gh'].includes(path.basename(w)));
      for (const [n, w] of words.entries()) if (n > 0 && (k < 0 || n < k) && /\s/.test(w)) calls.push(...publishingCalls(w, cwd));
      if (k > 0) calls.push(...publishingCalls(words.slice(k).map(quote).join(' '), cwd));
    } else if (tool === 'gh') {
      const sub = words.slice(1).find((w) => !w.startsWith('-'));
      let repo = env.GH_REPO ?? null; const files = []; const rest = [];
      for (let i = 1; i < words.length; i++) {
        const r = value(words, i, ['-R', '--repo']);
        if (r) { repo = r[0]; i += r[1] - 1; continue; }
        // A file whose text the call sends: --body-file, --notes-file, --input, and -F: a body file, except in `gh api`, where only `-F key=@file` reads one.
        const f = value(words, i, ['-F', '--body-file', '--notes-file', '--input', '--field']);
        if (f) {
          const field = sub === 'api' && (words[i] === '-F' || words[i].startsWith('--field'));
          if (!field) files.push(f[0] ?? '-');
          else if (String(f[0]).includes('=@')) files.push(String(f[0]).split('=@')[1]);
          i += f[1] - 1; continue;
        }
        if (!words[i].startsWith('-')) rest.push(words[i]);
      }
      if (!GH_WRITES.has(rest[0])) continue;
      // The target is the one the call names: a gist goes to an account, `gh api repos/<owner>/<name>/...` to that repository; neither is the folder's origin.
      if (rest[0] === 'gist') { repo = repo ?? '-'; if (rest[1] === 'create' || rest[1] === 'edit') files.push(...rest.slice(rest[1] === 'edit' ? 3 : 2)); }
      if (rest[0] === 'api' && !repo) {
        // The endpoint is the first word after `api` that is no flag and no flag's value; one that cannot be read is judged against no private exemption, never the folder's origin.
        const ep = apiEndpoint(words.slice(words.indexOf('api') + 1));
        const e = /^\/?repos\/([^/]+)\/([^/]+)/.exec(ep ?? '');
        repo = e ? `${e[1]}/${e[2]}` : '-';
      }
      if (rest[0] !== 'api' && GH_READS.has(rest[1])) continue;
      if (rest[0] === 'api' && !words.some((w) => /^(-X|--method)$/.test(w) || /^--method=/.test(w) || /^-[fF]$|^--(raw-)?field/.test(w) || w === '--input')) continue;
      calls.push({ kind: 'gh', dir: cwd, repo, files });
    }
  }
  return calls;
}

// The settings file: SPILLPROOF_CONFIG, else <SPILLPROOF_HOME>/config.json when it exists, else none. A named file that cannot be read is an error.
function loadSettings(env = process.env) {
  const named = env.SPILLPROOF_CONFIG;
  const file = named || (env.SPILLPROOF_HOME ? path.join(env.SPILLPROOF_HOME, 'config.json') : null);
  if (!file || (!named && !fs.existsSync(file))) return { settings: {} };
  try {
    const s = JSON.parse(fs.readFileSync(file, 'utf8'));
    const fault = settingsFault(s, 'settings'); if (fault) return { error: fault };
    for (const k of ['patternFile']) if (typeof s[k] === 'string') s[k] = path.resolve(path.dirname(file), s[k]);
    return { settings: s };
  } catch { return { error: 'the settings file cannot be read' }; }
}

const remoteRepo = (dir, remote) => {
  if (!remote) return null;
  if (/[:/]/.test(remote)) return repoOf(remote);
  const r = git(dir, ['remote', 'get-url', '--push', remote]);
  return r.status === 0 ? repoOf(r.stdout) : null;
};

// The findings of one `git push`: messages and authors, then the added lines, of each commit the remote does not hold yet.
// A named remote's tracking refs are what it holds; a push to a URL screens the whole history of the pushed ref.
function screenPush(screen, call) {
  const dir = call.dir;
  let remote = call.remote;
  if (!remote) { const b = git(dir, ['symbolic-ref', '--short', '-q', 'HEAD']); const c = b.status === 0 ? git(dir, ['config', `branch.${b.stdout.trim()}.remote`]) : null; remote = c && c.status === 0 ? c.stdout.trim() : 'origin'; }
  const named = !/[:/]/.test(remote);
  const flags = call.all ?? [];
  const sends = flags.includes('--mirror') ? ['--all'] : [...(flags.includes('--all') || flags.includes('--branches') ? ['--branches'] : []), ...(flags.includes('--tags') ? ['--tags'] : [])];
  const deleting = flags.includes('--delete') || flags.includes('-d');
  const srcs = deleting ? [] : call.refs.length ? call.refs.map((r) => r.replace(/^\+/, '').split(':')[0]).filter((s) => s && !s.startsWith('-')) : sends.length ? [] : ['HEAD'];
  if (!srcs.length && !sends.length) return { findings: [], texts: [], repo: remoteRepo(dir, remote) };
  const range = [...srcs, ...sends, ...(named ? ['--not', `--remotes=${remote}`] : [])];
  const log = git(dir, ['log', '--format=%H%x00%an <%ae>%n%cn <%ce>%n%B%x00', ...range, '--']);
  const patch = git(dir, ['log', '-p', '--format=', '--no-color', '--no-ext-diff', '--no-textconv', ...range, '--']);
  if (log.status !== 0 || patch.status !== 0) return { error: 'the commits to push cannot be read' };
  const out = [];
  const parts = log.stdout.split('\0');
  for (let i = 0; i + 1 < parts.length; i += 2) out.push(...scanText(screen, `commit:${parts[i].trim().slice(0, 8)}`, parts[i + 1]));
  out.push(...scanDiff(screen, patch.stdout));
  const texts = addedTexts(patch.stdout);
  for (let i = 0; i + 1 < parts.length; i += 2) texts.push([`commit:${parts[i].trim().slice(0, 8)}`, parts[i + 1]]);
  return { findings: out, texts, repo: remoteRepo(dir, remote) };
}

const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
const isMcpWrite = (name) => /github/i.test(name) && !/(^|__|_)(get|list|search|read)(_|$)/i.test(name.split('__').pop());

const deny = (why) => ({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `spillproof refused this call: ${why}` } });
const named = (findings) => {
  const shown = findings.slice(0, MAX_SHOWN).map((f) => `${f.rule} in ${f.file}${f.line ? `:${f.line}` : ''}`).join('; ');
  return `${shown}${findings.length > MAX_SHOWN ? `; and ${findings.length - MAX_SHOWN} more` : ''}. The matched text is not shown. Remove it, or, if the target repository is private, add it to privateRepos in the spillproof settings file.`;
};

// The hook's answer for one PreToolUse event: null to let the call run, or the deny object.
export function screenEvent(event, env = process.env) {
  const name = String(event?.tool_name ?? '');
  const input = event?.tool_input ?? {};
  const cwd = event?.cwd || process.cwd();
  const jobs = [];   // { push } or { repo }, each with the text and the files it publishes
  if (name === 'Bash') {
    for (const call of publishingCalls(input.command, cwd)) {
      if (call.kind === 'push') jobs.push({ push: call, text: [['command', input.command]] });
      else if (call.kind === 'commit') jobs.push({ repo: remoteRepo(call.dir, 'origin'), text: call.messages.map((m) => ['message', m]), files: call.files, dir: call.dir });
      else jobs.push({ repo: call.repo ? repoOf(call.repo) : remoteRepo(call.dir, 'origin'), text: [['command', input.command]], files: call.files, dir: call.dir });
    }
  } else if (isMcpWrite(name)) {
    const repo = input.owner && input.repo ? `${input.owner}/${input.repo}`.toLowerCase() : null;
    jobs.push({ repo, text: strings(input).map((s) => ['tool-input', s]) });
  }
  if (!jobs.length) return null;

  const set = loadSettings(env);
  if (set.error) return deny(`${set.error}, so the call cannot be screened (SPILLPROOF_CONFIG)`);
  const privateRepos = new Set((Array.isArray(set.settings.privateRepos) ? set.settings.privateRepos : []).map((r) => String(r).toLowerCase()));
  const screen = loadScreen({ patternFile: set.settings.patternFile, classes: { ticketTeams: set.settings.ticketTeams, privateRepoNames: set.settings.privateRepoNames }, env });
  if (screen.problems.length) {
    const p = screen.problems[0];
    return deny(`the pattern file has a problem (${p.rule}, line ${p.line}), so the call cannot be screened.`);
  }
  // The private list comes from the owner's command and is held in memory; gitleaks matches it. No answer refuses the call.
  const plain = readConfigured({ command: set.settings.privateListCommand || env.SPILLPROOF_PRIVATE_LIST_COMMAND, sources: set.settings.privateSources }, env) || { fault: 'no command is set that gives the private list: set SPILLPROOF_PRIVATE_LIST_COMMAND or privateSources' };
  if (plain.fault) return deny(`${plain.fault}. The call cannot be screened, so it is refused.`);
  const findings = []; const keyTexts = [];
  for (const job of jobs) {
    let repo = job.repo;
    if (job.push) {
      const r = screenPush(screen, job.push);
      if (r.error) return deny(`${r.error}, so the push cannot be screened.`);
      repo = r.repo;
      if (!(repo && privateRepos.has(repo))) { findings.push(...r.findings); keyTexts.push(...r.texts); }
    }
    if (repo && privateRepos.has(repo)) continue;
    const texts = [...job.text];
    for (const [label, t] of job.text) findings.push(...scanText(screen, label, t));
    for (const f of job.files ?? []) {
      if (f === '-') return deny('the text comes from standard input, which cannot be screened. Write it to a file and pass the file.');
      let t; try { t = fs.readFileSync(path.resolve(job.dir, f), 'utf8'); } catch { return deny(`the file ${path.basename(f)} cannot be read, so the call cannot be screened.`); }
      findings.push(...scanText(screen, path.basename(f), t));
      texts.push([path.basename(f), t]);
    }
    keyTexts.push(...texts);
  }
  // The built-in key rules of push mode, over the text of every call that is not to a private repository: one run, one set of rules.
  if (keyTexts.length) {
    const k = textFindings(keyTexts, env, privateToml(plain.lines));
    if (k.fault) return deny(`${k.fault} The key rules cannot run, so the call cannot be screened.`);
    findings.push(...k.findings);
  }
  return findings.length ? deny(named(findings)) : null;
}
