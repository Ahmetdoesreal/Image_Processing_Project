#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

mode=desktop
case "${1:-}" in
  --notebook) mode=notebook; shift ;;
  --install-samples) exec python3 -m image_spatter.sample_library ;;
  -h|--help)
    echo 'Run ./run.sh to open Electron or ./run.sh --notebook to open JupyterLab. Use ./run.sh --install-samples for the 100 sample pairs.'
    exit 0
    ;;
esac

python_is_ready() {
  local executable=$1
  [[ -x "$executable" ]] || return 1
  "$executable" -c '
import sys
import cv2
import defusedxml
import numpy
from PIL import __version__ as pillow_version
if sys.argv[1] == "notebook":
    import ipykernel
    import jupyterlab
    import matplotlib

pillow_major, pillow_minor = map(int, pillow_version.split(".")[:2])
sys.exit(sys.version_info < (3, 10) or (pillow_major, pillow_minor) < (11, 3))
' "$mode" >/dev/null 2>&1
}

python_executable="${IMAGE_SPATTER_PYTHON:-}"
if [[ -n "$python_executable" ]]; then
  if ! python_is_ready "$python_executable"; then
    echo 'IMAGE_SPATTER_PYTHON must point to a Python executable with the project dependencies installed.' >&2
    exit 1
  fi
else
  # Reuse a ready environment. Install in a local virtual environment on a fresh checkout.
  for prefix in "${VIRTUAL_ENV:-}" "${CONDA_PREFIX:-}" "$PWD/.venv" "$HOME/anaconda3/envs/imagepr_env"; do
    [[ -n "$prefix" ]] || continue
    candidate="$prefix/bin/python"
    if python_is_ready "$candidate"; then
      python_executable="$candidate"
      break
    fi
  done
  if [[ -z "$python_executable" ]]; then
    if ! command -v python3 >/dev/null || ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 10))'; then
      echo 'Install Python 3.10 or newer to run Image Spatter.' >&2
      exit 1
    fi
    python_executable="$PWD/.venv/bin/python"
    if ! "$python_executable" -m pip --version >/dev/null 2>&1; then
      python3 -m venv .venv
    fi
    echo 'Installing Python packages in .venv...'
    "$python_executable" -m pip install -r requirements.txt
  fi
fi

if [[ "$mode" == notebook ]]; then
  exec "$python_executable" -m jupyterlab Image_Spatter_Demo.ipynb "$@"
fi
export IMAGE_SPATTER_PYTHON="$python_executable"

if ! command -v npm >/dev/null; then
  echo 'Install Node.js 22.12 or newer with npm to run the desktop app.' >&2
  exit 1
fi

npm_command=(npm)
if ! node -e '
const [major, minor] = process.versions.node.split(".").map(Number);
process.exit(major < 22 || (major === 22 && minor < 12));
'; then
  npm_command=(npx --prefer-offline --yes --package=node@22 -- npm)
fi

# Reinstall only if the pinned Electron version or its binary is missing.
if ! node -e '
const { existsSync } = require("node:fs");
try {
  const required = require("./desktop/package.json").devDependencies.electron;
  const installed = require("./desktop/node_modules/electron/package.json").version;
  const binary = require("./desktop/node_modules/electron");
  process.exit(installed !== required || !existsSync(binary));
} catch {
  process.exit(1);
}
'; then
  echo 'Installing desktop packages...'
  "${npm_command[@]}" --prefix desktop ci --include=dev --no-audit --no-fund
fi

exec "${npm_command[@]}" --prefix desktop start -- "$@"
