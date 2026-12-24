#!/usr/bin/env node
// The publishing screen as a command a caller can run on any machine that has node.
//   screen.mjs places                 prints the places it covers, one per line
//   screen.mjs screen <place>         reads the payload on standard input: exit 1 refuses, 0 allows
// Exit 2 (never 0) when it cannot be trusted: no private word list, an unknown place, a fault. Output names a rule, the place and
// a line number only. The word list is found as the gate finds it (SPILLPROOF_WORDLIST or SPILLPROOF_HOME). Approved pictures
// are the SHA-256 lines of the file SPILLPROOF_APPROVED_PICTURES names (or --pictures); with none, every picture is unapproved.
import fs from 'node:fs';
import { parseCli, usageFail } from '../src/cli.mjs';
import { PLACES, makeScreen } from '../src/screen.mjs';
import { readPrivateList, privateToml } from '../src/privaterules.mjs';
import { textFindings } from '../src/gitleaks.mjs';

const NAME = 'spillproof-screen';
const USAGE = `usage: screen.mjs places | screen.mjs screen <${PLACES.join('|')}> [--wordlist file] [--pictures file] [--patterns file]`;
const { values: flags, positionals } = parseCli(NAME, USAGE, { allowPositionals: true, options: { help: { type: 'boolean', short: 'h' }, wordlist: { type: 'string' }, pictures: { type: 'string' }, patterns: { type: 'string' } } });
if (flags.help) { console.log(USAGE); process.exit(0); }
const [cmd, place] = positionals;
if (cmd === 'places' && positionals.length === 1) { console.log(PLACES.join('\n')); process.exit(0); }
if (cmd !== 'screen' || positionals.length !== 2) usageFail(NAME, 'give "places" or "screen <place>"', USAGE);
if (!PLACES.includes(place)) usageFail(NAME, `unknown place ${place}`, USAGE);
let buf;
try { buf = fs.readFileSync(0); } catch { buf = Buffer.alloc(0); }
// SPILLPROOF_PRIVATE_LIST_COMMAND: the private list as plain lines from a command; gitleaks matches it in memory (no hashed list needed).
const plain = process.env.SPILLPROOF_PRIVATE_LIST_COMMAND ? readPrivateList(process.env.SPILLPROOF_PRIVATE_LIST_COMMAND) : null;
if (plain?.fault) { console.error(`${NAME}: refused, ${plain.fault}`); process.exit(2); }
let res;
try { res = makeScreen({ wordlist: flags.wordlist, pictures: flags.pictures, patternFile: flags.patterns, noList: Boolean(plain) }); } catch { usageFail(NAME, 'the screen could not start', USAGE); }
if (res.problems.length) {
  for (const p of res.problems) console.error(`${NAME}: refused, ${p.rule}${p.why ? `: ${p.why}` : ''}`);
  process.exit(2);
}
const found = res.run(place, buf);
{
  const t = textFindings([[place, buf.toString('utf8')]], process.env, plain ? privateToml(plain.lines) : undefined);
  if (t.fault) { console.error(`${NAME}: refused, ${t.fault}`); process.exit(2); }
  for (const f of t.findings) found.push({ rule: f.rule, place, line: f.line });
}
for (const f of found) console.error(`${f.rule} ${f.place}:${f.line}`);
process.exit(found.length ? 1 : 0);
