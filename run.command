#!/usr/bin/env bash
# Finder does not inherit the Homebrew paths from interactive shells.
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
exec "$(dirname -- "$0")/run.sh" "$@"
