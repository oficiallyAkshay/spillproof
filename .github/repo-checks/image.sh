#!/bin/sh
# Prints the image of one stage of the Dockerfile beside this file. Fails when the stage is missing.
set -eu
awk -v n="$1" '$1 == "FROM" && $4 == n { print $2; found = 1 } END { exit !found }' "$(dirname "$0")/Dockerfile"
