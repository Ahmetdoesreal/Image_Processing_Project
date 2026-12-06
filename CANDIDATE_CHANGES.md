# Main candidate changes

This branch contains a [Jupyter demo](Image_Spatter_Demo.ipynb) and an [interactive desktop app](README.md#desktop-application) powered by one local Python engine.

The Sample Library, Practice, and notebook share 100 verified cases. The input and three tools appear together on a single edited file. [Per-photo measurements](data/forensic-samples/THREE_TOOL_RESULTS.md)

Verified sample lessons mark the documented edit as soon as a photo opens. The [sample guide](data/forensic-samples/README.md) lists the cases, tools, and source credits.

Review shows the original boxes from both copy-move tools when they find the same repeat. A narrow block match can now agree with larger feature boxes when the regions and the direction of the repeat line up.

The example panel can zoom to the documented edit. A second ELA color scale makes faint differences visible and applies to saved comparison PNGs. The pasted tower provides a published example of when to use it.

| Stage | Additions |
|---|---|
| Notebook integration · `a2d956d` | Added İrem’s six examples using the existing image assets and made the default sample portable. |
| Academic prototype · `372bfa6` | Added local image selection, two-quality ELA comparison, nine controlled measurements, a technical report, and six offline slides. |
| Desktop 1.1 · `e7f8868` | Added synchronized zoom and pan, keyboard inspection, and local PNG comparison export. |
| Shared engine · `d3d9e82` | Moved ELA computation into `image_spatter/ela.py`. The notebooks verify their manual calculation against it, and Electron calls it through a local subprocess. |
| GIF walkthrough · `d69666e` | Recorded the desktop workflow and linked it from the README. |
| Desktop 1.2 | Localized the current interface and teaching text to English, added copy-move candidates and metadata provenance highlights, and added focused tests. |
| Desktop 1.3 | Added a local noise-residual map and notebook experiment, clarified the Copy-move detection panel, and tested a rotated pasted patch. Refreshed the notebook outputs and recorded the full 1.3 walkthrough, including the noise panel. |
| Desktop 2.0 | Added Forensics Studio with linked split and quad views, a second copy-move method and benchmark, level sweep, brightness gradients, color components, histogram, pixel inspection, and JPEG settings. Added plain-language guidance in the app, a [Studio guide and GIF](STUDIO_GUIDE.md), and a runnable Studio section in the main notebook. |
| One-command launch and course review | Added `./run.sh` for the desktop and `./run.sh --notebook` for JupyterLab. Clarified the analysis and interface steps, and verified the academic measurements and Studio output against the previous version. |
| Studio inspection controls | Added keyboard inspection, exact value entry, example-led tool explanations, Edit clues, direct comparison with an earlier image, and raw metadata. |
| Published examples | Added eight licensed before-and-after examples across three difficulty groups, one-click comparison with the matching earlier image, and notebook comparisons. [Sample sources and observations](data/forensic-samples/README.md) |
| Guided practice | Added nine exercises with hints, matching close-ups, and answers. Added same-position switching for file comparisons and a contrast magnifier for single images. |
| Large sample library and practice | Added an optional download of 100 published pairs, then selected six of those pairs for guided lessons with verified regions and matching close-ups. |
| Automatic review and Colab | Added a dedicated Review workspace with marked regions, matching close-ups, file notes, direct access to individual tools, a persistent side rail, and a keyboard guide. The main notebook uses the same analysis with a manual image or Colab upload. [Desktop guide](STUDIO_GUIDE.md) · [Colab guide](COLAB.md) |
| Windows and macOS launchers | Added one-command startup for Windows, a Finder launcher for macOS, and shared setup for Electron and Jupyter. Updated macOS shortcuts to avoid the system screenshot keys. [Launch commands](README.md#desktop-application) |
| Course tools | Added gamma and histogram equalization, manual and automatic brightness masks, and a Fourier spectrum. The notebook uses the same Python functions and includes a repeatable stripe example. [Course tools guide](STUDIO_GUIDE.md#course-tools) |
| High bit depth | 16-bit and floating-point grayscale images keep their tonal range instead of decoding almost white. Review, saved comparisons, and the notebook name each conversion. The Colab setup can fetch a chosen branch. |

## Snapshot from the shared-engine milestone

These Git diff counts describe the shared-engine milestone (`d3d9e82`) and exclude this log.

| Comparison base | Files | Lines added | Lines removed |
|---|---:|---:|---:|
| Original `main` · `2d847f0` | 25 | 1,485 | 242 |
| Integrated notebook milestone · `a2d956d` | 24 | 1,394 | 152 |
| Desktop 1.1 · `e7f8868` | 10 | 109 | 193 |

The original comparison included notebook JSON, documentation, and the package lockfile. Desktop and Python source accounted for 781 lines across 11 files at that milestone.
