# A stranger's setup (test fixture)

Made up for the tests. No name here belongs to anyone.

- `clones/`: two private folders of the stranger. `quillfeather-vexbridge` becomes a git clone in the test (made-up author and remote); `harrowgate-notes` stays a plain folder.
- `repo/`: the stranger's public repository, clean.

The three leaks the tests lay over `repo/` are not stored. `test/plants.mjs` puts them together while the test runs: a private word from the clones (`README.md` line 5), a home path (`src/index.js` line 4) and a private address (`src/mirrors.js` line 3).
