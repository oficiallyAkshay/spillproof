---
kind: fix
---
The repository audit now reads more of the text on GitHub: a read that a rate limit or a passing fault refused is tried again, a picture or release file that failed is tried again, and one text that gitleaks cannot scan is named alone instead of leaving the whole group unread. What still cannot be read is counted by reason (`not read by reason` lines and `unreadableBy` in `--json`) and never counts as clean.
