// The command line is part of the contract (contract/commands.json): the engine answers it, and a change on one side only fails here.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { commandProblems } from '../scripts/command-check.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const commands = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'contract', 'commands.json'), 'utf8'));

test('the engine answers the command line of the contract', () => {
  assert.deepEqual(commandProblems(commands()), []);
});

test('a renamed word, a renamed flag or a flag the engine lacks fails', () => {
  const word = commands(); word.parts.rules.word = 'rule';
  assert.match(commandProblems(word).join('\n'), /rules .*bad_request/);
  const flag = commands(); flag.parts.status.flags.from = '--no-such-flag';
  assert.match(commandProblems(flag).join('\n'), /does not know a flag/);
  const run = commands(); run.parts.report.flags.run = '--run';
  assert.match(commandProblems(run).join('\n'), /report .*does not know a flag/);
  const prefix = commands(); prefix.prefix = ['contract'];
  assert.notDeepEqual(commandProblems(prefix), []);
  const program = commands(); program.program = 'other';
  assert.match(commandProblems(program).join('\n'), /not a command of package.json/);
});

test('the contract names a command for every part but the error', () => {
  assert.deepEqual(Object.keys(commands().parts).sort(), ['actions', 'report', 'repositories', 'rules', 'runs', 'status']);
  assert.deepEqual(commands().parts.report.flags, {});
});
