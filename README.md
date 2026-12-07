# Image Spatter

Image Spatter is a local image-inspection project. It compares JPEG recompression differences, highlights possible repeated regions, maps local noise variation, and shows metadata clues about capture and editing.

- **Jupyter demo** · [Run the notebook](Image_Spatter_Demo.ipynb) to review your own photo or follow the ELA calculation. [Open in Google Colab](https://colab.research.google.com/github/Ahmetdoesreal/Image_Processing_Project/blob/academic-submission/Image_Spatter_Demo.ipynb)
- **Interactive desktop app** · Open an image in **Review** for automatic findings. Open the matching inspection tool or compare with an earlier copy.

**[Desktop guide and GIFs](STUDIO_GUIDE.md)** · [Google Colab setup](COLAB.md) · [ELA comparison GIF walkthrough](ELECTRON_DEMO.md) · [Candidate changes](CANDIDATE_CHANGES.md)

[Final report and class presentation](#reports-and-teaching-materials)

## Desktop application

Install Python 3.10 or newer with `venv` and Node.js 22.12 or newer with npm. Python 3.13 and Node.js 22 are used for the platform checks. Open a terminal in the project folder and run the command for your system. [Python downloads](https://www.python.org/downloads/) · [Node.js downloads](https://nodejs.org/en/download)

| System | Desktop command |
|---|---|
| Windows (PowerShell or Command Prompt) | `.\run.cmd` |
| macOS (Apple silicon or Intel) | `./run.sh` from Terminal, or open `run.command` from Finder |
| Linux | `./run.sh` |

The first launch needs internet access. The launcher uses a configured environment or installs Python packages into a local `.venv`, installs the pinned Electron build for the current platform, and opens the app. Later launches use the installed packages. Set `IMAGE_SPATTER_PYTHON` to the absolute path of a prepared interpreter to choose an environment. When moving the project between computers, copy the source files and let the launcher recreate `.venv` and `desktop/node_modules` on the destination.

### Supported images

Open JPEG, PNG, WebP, AVIF, BMP or TIFF files up to 24 megapixels. 16-bit and floating-point grayscale images are scaled to the 8-bit range so their full tonal range stays visible. Transparent areas are placed on white. The summary line under the image names any such conversion, and so do saved comparison PNGs and the notebook.

### Learn what to look for

Select **Start practice** and begin with the astronaut badge. Each practice photo opens with an outline and a short explanation. Select **Open in Review** to see the photo and three results together. Features and Blocks show the same repeated area. ELA makes the JPEG difference visible. [Practice walkthrough](STUDIO_GUIDE.md#start-with-practice)

### Review and Forensics Studio

**Review** marks unusually grainy or smooth patches and repeated details as soon as a photo opens. Select a finding to see matching close-ups and open its tool in **Forensics Studio**. File metadata appears alongside the findings so you can check for editing or export notes. Use **Compare with an earlier copy** to see what changed between two aligned images.

Each Studio tool has a plain-English example. Press **F1** to open the keyboard guide. Use Tab and the arrow keys to inspect images and histograms, and type exact values for zoom, opacity, and levels. Use **Search samples** to find a scene, tool, or sample ID. **Category** narrows the list by scene. [Studio guide](STUDIO_GUIDE.md) · [Sample sources and test results](data/forensic-samples/README.md)

The **Course tools** group in Studio includes **Tone and shadows**, **Brightness mask**, and **Fourier spectrum**. Use them to make dark details easier to see, pick out regions with similar brightness, and inspect regular patterns. [Course tools and examples](STUDIO_GUIDE.md#course-tools)

The project includes 100 controlled edits on real photos. Every case shows the same region in three tool outputs. [All 100 measurements](data/forensic-samples/THREE_TOOL_RESULTS.md) · [Sample walkthrough and credits](data/forensic-samples/README.md)

### ELA comparison

1. Choose **Open image** or use the bundled **Controlled edit · Astronaut badge** example.
2. Set **JPEG A** and **JPEG B**, then select **Compare** to recompute the ELA maps. Drag any zoomed panel or use the arrow keys to pan all three. **Show overlay** and **Opacity** blend the heatmap with the input.
3. Check **Copy-move detection** for matching patches within the image. Numbered A/B boxes mark each candidate pair on the input. Turn off **Show matches on input** to inspect the image without boxes.
4. Open **Noise analysis** to compare the input with a fixed-scale map of local residual strength. The median and 95th percentile summarize the full-resolution map.
5. Open **Metadata** to review the original file’s readable EXIF, GPS, PNG text, and XMP fields. **Highlighted fields only** filters to provenance clues.
6. Use **Save PNG** to export the full input and both ELA views with JPEG settings, measurements, and overlay opacity. The comparison export contains only the ELA comparison.

| Metadata highlight | How to read it |
|---|---|
| Camera information | Make, model, lens, and exposure fields describe a reported capture device. An exported or edited file can retain them. |
| Known editor | A software or creator-tool tag contains a recognized editor or processing tool, such as Photoshop, Lightroom, GIMP, or ImageMagick. It may identify an export as well as an edit. |
| Edit history or derived asset | The XMP record describes a processing step or references a source asset. |
| Software tag, save history, or timestamp | Use the reported tool, save events, and times as context when comparing versions of a file. |

The editor signatures are defined in [the metadata module](image_spatter/metadata.py). Metadata can be modified or removed. Missing camera information and absent edit markers leave provenance uncertain. [Pillow metadata API](https://pillow.readthedocs.io/en/stable/reference/Image.html#PIL.Image.Image.getexif)

Duplicate detection matches local SIFT features within one image and uses geometric agreement to group likely pairs. The desktop app processes the image locally and reports up to four candidates. Smooth, small, or heavily transformed copies can be missed, and genuine repeated patterns can produce matches. The boxes show feature-supported regions rather than exact masks. [OpenCV feature matching](https://docs.opencv.org/4.x/d5/d6f/tutorial_feature_flann_matcher.html)

Noise analysis subtracts a Gaussian-blurred grayscale image (σ = 1.2) and measures local residual RMS in a 15 × 15 window. The heatmap uses a fixed 0–20 grayscale-level display range, so different regions and images can be compared on the same scale. Highlighted areas can contain noise, texture, sharp edges, or compression artifacts. [OpenCV image filters](https://docs.opencv.org/3.4.9/d4/d86/group__imgproc__filter.html)

## Notebook demo

On Linux or macOS, run this from the repository root:

```bash
./run.sh --notebook
```

On Windows, run `.\run.cmd --notebook` from the project folder. These commands open JupyterLab and use the same environment setup as the desktop launcher. The notebook mode requires Python.

Run **Set up the notebook**. In **Review your own photo**, set an image path or choose an ID shown under `review_sample_id`. Run **Automatic findings** to see the tool output. An earlier copy is optional for your own files. In Colab, you can choose a local file using the upload picker. [Colab setup and upload steps](COLAB.md)

Select **Run All** for the controlled experiment. Both the control and pasted-badge examples receive the same final JPEG encoding. The notebook demonstrates JPEG recompression and channel differences by hand and compares its calculation with the shared [Python engine](image_spatter/ela.py).

The **Custom image** section runs independently. Set `custom_image_path` to a local image or `None` to skip. Quality, display scale, opacity, and an optional `(x, y, width, height)` region can be adjusted. Custom exports in `outputs/custom/` contain the comparison, raw ELA array, quality metrics, and an optional region summary. Change `custom_save_outputs` to disable writes.

Sections 9 and 13 run verified samples from the desktop catalog. Both show the input, Features, Blocks, and ELA together on the edited photo. Sections 10–12 explain the shared copy-move, metadata, noise, and Studio routines. Section 14 applies the course tools to a chosen photo and uses synthetic stripes to show where a repeated pattern appears in the spectrum.

ELA visualizes mean absolute differences across three color channels after recompression. For non-JPEG inputs it displays differences introduced by conversion to JPEG. Ordinary texture and sharp edges can produce large values. The known mask in the controlled demo marks the patch placement from the experiment. [Forensically’s ELA explanation](https://29a.ch/photo-forensics/#error-level-analysis)

## Reading the code for COM0418

Start with the first six sections of the notebook. They show how to read an image, save a JPEG copy, compare pixels, and plot the result. The [ELA implementation](image_spatter/ela.py) uses the same steps. The academic report describes the controlled comparison used to check them. [Report](academic/REPORT.md)

The optional Studio tools follow the same pattern. Read the [Python analysis tools](image_spatter/studio.py) for array operations and start with the [feature-based method](image_spatter/duplicates.py) or the [block-based method](image_spatter/block_clones.py) to see how matching details become paired boxes. Electron calls the Python commands and displays the returned measurements and preview images.

## Reports and teaching materials

| Resource | Contents |
|---|---|
| [Final project report](academic/final/Image_Spatter_Project_Report.docx) | Methods, evaluation, discussion and conclusions |
| [Class presentation (PowerPoint)](academic/final/Image_Spatter_Sunum.pptx) and [PDF](academic/final/Image_Spatter_Sunum.pdf) | 21 slides with nine tools and live demo steps. The PowerPoint includes speaker notes. |
| [Technical report](academic/REPORT.md) and [evaluation data](academic/evaluation.csv) | Controlled academic ELA experiment and measured quality comparison |
| [V1 class presentation](academic/presentation.html) | Offline slides with keyboard navigation |
| [Guided ELA notebook (revision 2)](Image_Spatter_Demo_V2_Anlatimli.ipynb) | Narrated version of the notebook experiment with its own output directory |
| [V3 HTML demo](Image_Spatter_V3_Sade_Anlatim.html) | Standalone visual explanation with quality and opacity controls |
| [V1 project overview](Image_Spatter_V1_Proje_Anlatimi.ipynb) | Original scope, architecture, schedule, and presentation notes |
| [Compositor experiments](Image_Spatter_Compositor_Denemeleri.ipynb) | Layer renders and full-resolution ELA comparisons |
| [İrem image report](data/iremimg/outputs/index.html) | Six images, three views each, and eight JPEG settings |
| [Version guide](VERSIONS.md) | Entry points and output locations |

Run the focused engine tests with `python -m unittest discover -s tests`.
