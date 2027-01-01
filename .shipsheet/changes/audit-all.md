---
kind: feature
title: Check all your repositories
note: Check all your public repositories with one command, three at a time, and read the result in one local report.
picture: .github/notes/audit-all.svg
---
Adds `spillproof --audit-all [owner]`: a small in-process queue (3 at a time by default), a local report at `~/.spillproof/report.json` rewritten after each repository, activity records, resumable runs, rate-limit waits, and release files downloaded once and read again only when they or the rules change.
