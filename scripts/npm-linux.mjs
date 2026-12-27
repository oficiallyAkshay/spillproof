// The `npm-linux` step of ci, on a clean Linux runner: the same check as the `npm-mac` step (scripts/npm-mac.mjs), under its own name.
//   node scripts/npm-linux.mjs [--version <x.y.z>] [--wait-minutes <n>] [--tarball <file>] [--no-hook]
// It installs spillproof from npm, builds a private list from the words of two sample clones, sees one made-up leak refused before a
// push, and a clean push go through. The last line it prints is PASS or FAIL, and the log holds the installed version.
process.argv.push('--name', 'npm-linux');
await import('./npm-mac.mjs');
