// The ci workflow also runs every day on main, so a break from outside shows without a change.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../src/selfcheck.mjs';

const text = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');

test('ci has a daily schedule', () => {
  assert.match(text, /^ {2}schedule:\n {4}- cron: "\d+ \d+ \* \* \*"$/m);
});

test('the scheduled run holds the 8 refuses- steps', () => {
  const steps = text.match(/^ {6}- name: refuses-[a-z-]+$/gm) || [];
  assert.equal(steps.length, 8);
});
