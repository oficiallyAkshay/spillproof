---
kind: fix
---
A push now records the time of each part (private list, remote, reading, text scan, commit scan, gitleaks starts) in the activity record, as numbers only. The texts gitleaks reads as plain text go in one batch and one gitleaks start, so a large push or a merge of main ends in under 5 seconds. Nothing is skipped: a push that would leak is still refused.
