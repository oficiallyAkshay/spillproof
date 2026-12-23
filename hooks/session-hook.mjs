#!/usr/bin/env node
// spillproof session hook (Claude Code PreToolUse). Reads the event from standard input and prints a deny object when the call
// would publish private text (src/session.mjs). Settings: SPILLPROOF_WORDLIST or SPILLPROOF_HOME, and SPILLPROOF_CONFIG for the
// settings file (patternFile, privateRepos). Install: see hooks/claude-hooks.json.
import { screenEvent } from '../src/session.mjs';

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { input += c; });
process.stdin.on('end', () => {
  let out;
  try { out = screenEvent(JSON.parse(input)); } catch (e) {
    // A hook that fails must not let a publishing call through unscreened.
    out = { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `spillproof refused this call: the session hook failed (${e && e.code ? e.code : 'error'}), so the call cannot be screened.` } };
  }
  if (out) process.stdout.write(`${JSON.stringify(out)}\n`);
});
