#!/usr/bin/env bash
set -e

project=$(cd -- "$(dirname -- "$0")" && pwd)
if [ -n "${IMAGE_SPATTER_PYTHON:-}" ]; then
  exec "$IMAGE_SPATTER_PYTHON" "$project/run.py" "$@"
fi
if command -v python3 >/dev/null 2>&1; then
  exec python3 "$project/run.py" "$@"
fi
echo 'Install Python 3.10 or newer and reopen the terminal.' >&2
exit 1
