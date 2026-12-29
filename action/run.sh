#!/bin/sh
# Spillproof action: screens the commits a pull request or a push adds. Reads only these variables, set by action.yml:
# EVENT, BASE, HEAD, DEFAULT_BRANCH, ACTION_PATH, REFUSED (names of inputs that were given, if any).
set -eu
if [ -n "${REFUSED:-}" ]; then
  echo "spillproof: the action uses the general rules only and takes no private list, hashes or settings file" >&2
  exit 2
fi
case "$HEAD" in *[!0-9a-f]*|'') echo "spillproof: no head commit to scan" >&2; exit 2 ;; esac
case "$BASE" in *[!0-9a-f]*) echo "spillproof: the base is not a commit id" >&2; exit 2 ;; esac
case "$BASE" in 0*) if [ -z "$(printf '%s' "$BASE" | tr -d 0)" ]; then BASE=""; fi ;; esac

# gitleaks: version pinned, archive checked against its published sha256; skipped when one is already installed.
if ! command -v gitleaks >/dev/null 2>&1; then
  tmp="${RUNNER_TEMP:-/tmp}"
  case "$(uname -m)" in
    x86_64|amd64) arch=x64; sum=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb ;;
    aarch64|arm64) arch=arm64; sum=e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080 ;;
    *) echo "spillproof: no gitleaks archive for this machine type: $(uname -m)" >&2; exit 2 ;;
  esac
  curl -fsSL -o "$tmp/gitleaks.tar.gz" "https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_${arch}.tar.gz"
  echo "$sum  $tmp/gitleaks.tar.gz" | sha256sum -c - >/dev/null
  tar -xzf "$tmp/gitleaks.tar.gz" -C "$tmp" gitleaks
  sudo install -m 0755 "$tmp/gitleaks" /usr/local/bin/gitleaks
fi

# The public event: the whole repository, files, history, pull request text, releases and tags, by the general rules. The
# admin token (SPILLPROOF_ADMIN_TOKEN, if given) is read only by that command, for the one switch to private.
if [ "$EVENT" = public ]; then
  case "$REPOSITORY" in */*) ;; *) echo "spillproof: no repository name" >&2; exit 2 ;; esac
  SPILLPROOF_PUBLIC_AT="${PUBLIC_AT:-}"; export SPILLPROOF_PUBLIC_AT
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
    out="${RUNNER_TEMP:-/tmp}/spillproof-public.txt"
    set +e; node "$ACTION_PATH/bin/spillproof.mjs" --on-public "$REPOSITORY" > "$out"; code=$?; set -e
    cat "$out"; cat "$out" >> "$GITHUB_STEP_SUMMARY"
    exit "$code"
  fi
  exec node "$ACTION_PATH/bin/spillproof.mjs" --on-public "$REPOSITORY"
fi
# The commits must be here: deepen a shallow checkout only as far as needed.
fetch() { git fetch -q --no-tags --no-recurse-submodules "$@" 2>/dev/null || true; }
if [ -z "$BASE" ] && [ "$EVENT" = push ] && [ -n "${DEFAULT_BRANCH:-}" ]; then
  fetch origin "$DEFAULT_BRANCH"
  BASE=$(git rev-parse -q --verify "refs/remotes/origin/$DEFAULT_BRANCH^{commit}" 2>/dev/null || true)
fi
if ! git cat-file -e "$HEAD^{commit}" 2>/dev/null; then fetch --depth=1 origin "$HEAD"; fi
if [ -n "$BASE" ] && ! git cat-file -e "$BASE^{commit}" 2>/dev/null; then fetch --depth=1 origin "$BASE"; fi
if [ "$(git rev-parse --is-shallow-repository)" = true ]; then
  git rev-list "$HEAD" ${BASE:+--not "$BASE"} >/dev/null 2>&1 || fetch --unshallow origin
fi

exec node "$ACTION_PATH/bin/spillproof.mjs" --ci ${BASE:+--base "$BASE"} --head "$HEAD"
