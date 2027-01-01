---
kind: fix
---
Add `spillproof --remove-setup`, which removes the hooks that `--setup` installed and puts git's global hooks folder back as it was. The seven ways to set spillproof up now each run in CI on a fresh Mac and a fresh Linux machine.
