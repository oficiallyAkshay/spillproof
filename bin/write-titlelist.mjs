#!/usr/bin/env node
// Writes the title list: one tracker title a line on standard input, a salted-hash file on the path given (a new random salt).
import fs from 'node:fs';
import crypto from 'node:crypto';
import { writeWordlist } from '../src/wordlist.mjs';
import { titleKey } from '../src/classes.mjs';

const out = process.argv[2];
if (!out) { console.error('usage: write-titlelist.mjs <out file> < titles.txt'); process.exit(2); }
const titles = fs.readFileSync(0, 'utf8').split('\n').map(titleKey).filter((t) => t.length >= 8);
console.log(`${writeWordlist(out, crypto.randomBytes(16).toString('hex'), titles)} titles written`);
