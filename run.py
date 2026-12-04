"""Start the Image Spatter desktop app or notebook from a source checkout."""

import json
import os
from pathlib import Path
import shutil
import subprocess
import sys


PROJECT = Path(__file__).resolve().parent
DESKTOP = PROJECT / "desktop"
VENV = PROJECT / ".venv"

PYTHON_CHECK = """
import sys
import cv2
import defusedxml
import numpy
from PIL import __version__ as pillow_version
if sys.argv[1] == "notebook":
    import ipykernel
    import jupyterlab
    import matplotlib
sys.exit(sys.version_info < (3, 10) or tuple(map(int, pillow_version.split(".")[:2])) < (11, 3))
"""

NODE_CHECK = """
const [major, minor] = process.versions.node.split('.').map(Number);
process.exit(major < 22 || (major === 22 && minor < 12) ? 1 : 0);
"""

ELECTRON_CHECK = """
const { existsSync } = require('node:fs');
const expected = require('./package.json').devDependencies.electron;
const installed = require('./node_modules/electron/package.json').version;
process.exit(expected === installed && existsSync(require('electron')) ? 0 : 1);
"""


def succeeds(command, cwd=PROJECT):
    try:
        return subprocess.run(command, cwd=cwd, stdout=subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL).returncode == 0
    except OSError:
        return False


def environment_python(prefix):
    prefix = Path(prefix)
    if os.name == "nt":
        # Windows venvs put Python in Scripts. Windows Conda keeps it at the root.
        venv_python = prefix / "Scripts" / "python.exe"
        return venv_python if venv_python.is_file() else prefix / "python.exe"
    return prefix / "bin" / "python"


def choose_python(mode):
    configured = os.environ.get("IMAGE_SPATTER_PYTHON")
    if configured:
        python = Path(configured).expanduser().absolute()
        if not succeeds([python, "-c", PYTHON_CHECK, mode]):
            raise RuntimeError("IMAGE_SPATTER_PYTHON must point to Python 3.10 or newer with the project dependencies.")
        return python

    prefixes = [os.environ.get("VIRTUAL_ENV"), os.environ.get("CONDA_PREFIX"),
                VENV, Path.home() / "anaconda3" / "envs" / "imagepr_env"]
    for prefix in filter(None, prefixes):
        candidate = environment_python(prefix)
        if candidate.is_file() and succeeds([candidate, "-c", PYTHON_CHECK, mode]):
            return candidate.absolute()

    python = environment_python(VENV)
    if not succeeds([python, "-m", "pip", "--version"]):
        subprocess.run([sys.executable, "-m", "venv", VENV], cwd=PROJECT, check=True)
        python = environment_python(VENV)
    print("Installing Python packages in .venv...", flush=True)
    subprocess.run([python, "-m", "pip", "install", "-r", PROJECT / "requirements.txt"],
                   cwd=PROJECT, check=True)
    if not succeeds([python, "-c", PYTHON_CHECK, mode]):
        raise RuntimeError("The Python packages installed but could not load. Check imports with the .venv Python.")
    return python


def start_desktop(python, arguments):
    node = shutil.which("node")
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not node or not npm:
        raise RuntimeError("Install Node.js 22.12 or newer with npm and reopen the terminal.")

    node_command = [node]
    npm_command = [npm]
    if os.name == "nt":
        npm_cli = Path(npm).parent / "node_modules" / "npm" / "bin" / "npm-cli.js"
        if npm_cli.is_file():
            npm_command = [node, npm_cli]
    if not succeeds([node, "-e", NODE_CHECK]):
        npx = shutil.which("npx")
        if os.name == "nt" or not npx:
            raise RuntimeError("Install Node.js 22.12 or newer and reopen the terminal.")
        prefix = [npx, "--prefer-offline", "--yes", "--package=node@22", "--"]
        node_command = [*prefix, "node"]
        npm_command = [*prefix, "npm"]

    if not succeeds([*node_command, "-e", ELECTRON_CHECK], cwd=DESKTOP):
        print("Installing desktop packages...", flush=True)
        # Only send fixed install arguments to npm.cmd on Windows. Launch Electron
        # through Node directly so paths and app arguments never pass through cmd.
        subprocess.run([*npm_command, "ci", "--include=dev", "--no-audit", "--no-fund"],
                       cwd=DESKTOP, check=True)
    environment = {**os.environ, "IMAGE_SPATTER_PYTHON": str(python)}
    return subprocess.call([*node_command, DESKTOP / "launch.cjs", *arguments],
                           cwd=DESKTOP, env=environment)


def main(arguments):
    option = arguments[0] if arguments else ""
    if option in {"--help", "-h"}:
        launcher = "run.cmd" if os.name == "nt" else "./run.sh"
        print(f"{launcher} opens Electron with the verified samples. Add --notebook for JupyterLab.")
        return 0
    if sys.version_info < (3, 10):
        raise RuntimeError("Install Python 3.10 or newer and reopen the terminal.")
    if option == "--install-samples":
        catalog = PROJECT / "data" / "forensic-samples" / "verified.json"
        samples = json.loads(catalog.read_text(encoding="utf-8"))
        missing = [sample["file"] for sample in samples if not (PROJECT / sample["file"]).is_file()]
        if missing:
            raise RuntimeError("Restore the bundled sample files: " + ", ".join(missing))
        print(f"All {len(samples)} verified samples are included and ready to use.")
        return 0
    if option == "--notebook":
        python = choose_python("notebook")
        return subprocess.call([python, "-m", "jupyterlab", "Image_Spatter_Demo.ipynb", *arguments[1:]],
                               cwd=PROJECT)
    return start_desktop(choose_python("desktop"), arguments)


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except subprocess.CalledProcessError as error:
        sys.exit(f"Setup failed with exit code {error.returncode}. Check the installation output above.")
    except (OSError, RuntimeError) as error:
        sys.exit(str(error))
