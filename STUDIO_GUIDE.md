# Image Spatter Forensics Studio

Open an image or choose **Try controlled edit**. **Review** marks areas worth a closer look and shows close-ups you can compare. The sample has a badge copied from the astronaut’s suit to the top-right corner.

When Features and Blocks mark the same repeat, use **Show boxes from** to switch between their outlines and close-ups. Box A stays on the same side when you switch. Features can mark a broad area while Blocks finds a smaller strip within it.

![Features and Blocks mark different parts of the same copied badge.](docs/electron-demo/compare-copy-move-tools.gif)

![Review shows copied areas and a grain change with close-ups. The demo also opens the difference map and keyboard guide.](docs/electron-demo/automatic-review.gif)

## Start with practice

Select **Start practice** in the app. The first exercise shows a badge pasted in front of a rocket. **Show hint** dims the rest of the photo and points to the affected area. **Reveal change** enlarges that area in both files and explains what to look for. Choose **Same spot** and use **Space** on the focused photo, or click **Show Before** or **Show After**. Each switch keeps the exact same crop in view.

![Practice opens the astronaut example, outlines the changed region, and switches between matching close-ups of the rocket and the pasted badge.](docs/electron-demo/practice.gif)

With the 100-pair library installed, six more guided lessons appear automatically. Try **Park lights** for an added pole or **Playground fence** for a patch that hides part of the wire fence. **Tower by the road** and **Shop ceiling** show brightness or color edits while the objects stay in place. The **Show hint** outlines in these lessons were checked against both source photos.

Use **Next** to progress from clearly visible changes to small edits such as the door in **Mountain town** and the blurred step edges in **Church courtyard**. Select **Review** to return to your open image.

## Inspect a possible edit

1. In **Review**, select a finding to see the marked area. **Repeated detail** offers two close-ups. Pairs found by both tests appear first. Matches supported by fewer features or by the block test alone are under **Weaker matches**. Natural repeats such as windows can match. **Grainier or smoother than nearby areas** compares the photo detail with the same crop of the noise map. Focus, busy surfaces, and camera processing can also affect the result.
2. If you have a trusted earlier file, choose **Compare with an earlier copy**, then **Choose earlier image**. The images need the same size and framing. Black in the map means the colors match. Yellow marks the largest changes. **Mark larger changes** groups changes that are close together. For **Controlled edit** or a published sample, select **Use sample original**. Choose **Same spot** to switch versions while keeping your zoom and position.
3. Check **File notes** for the name of an editor or a recorded processing step. A routine export can leave the same note. Select **View metadata** and enable **Show raw metadata** to see the stored fields, including tag IDs and available XMP text. Large values and binary fields show a preview. [Pillow image format metadata](https://pillow.readthedocs.io/en/stable/handbook/image-file-formats.html)

## Find a sample

In **Sample library**, search by scene, tool, file name, or ID. Try `traffic`, `noise analysis`, `ELA`, or `CG-072`. Use **Category** to limit the list to an edit type, or choose **Single-image demos** for examples with a visible result from one file. The search and category filters work together.

Press **Enter** in search to open a single result or move to the sample menu when several match. Press **Down Arrow** to focus the menu, or **Escape** to clear the search. Browsing keeps the currently open image in view until you choose another.

Sample names ending in **Easy**, **Moderate**, or **Subtle** open in **Review** with a dashed box around the documented edit. The explanation tells you what to look for. Numbered boxes appear when the tool finds an area worth checking. Try `grass patch subtle` to find a person removal or `arena easy` to find an example that repeats traffic.

Select **Zoom to edit** to center the picture on the dashed box. Focus moves to the picture so you can pan with the arrow keys. **Fit** returns to the whole image.

| Sample | What to open |
|---|---|
| **Street traffic** and **City roofline** | **Review** shows matching crops from two places in the same photo. |
| **Sky grain** | In **Review**, select **Grainier than nearby areas** and **Open noise tool**. |
| **Mural JPEG history** | In **Forensics Studio**, select **ELA · JPEG A** at quality 80. The square on the mural responds more strongly than its surroundings. |
| **Tower above the houses** | Open **ELA · JPEG A** at quality 80 and use **0–5 · Small differences** to see the tower stand out from the sky. The standard 0–20 scale leaves room for larger differences. |

![Zooming to the pasted tower and comparing the two ELA display scales.](docs/electron-demo/ela-small-differences.gif)

![Searching for easy and subtle edits, then opening traffic, grass, and sky examples in Review.](docs/electron-demo/sample-library.gif)

[Sample list, sources, and test results](data/forensic-samples/README.md)

## Use the keyboard and enter exact values

Use **Tab** to move forward through controls and **Shift + Tab** to move back. Press **Space** on buttons and checkboxes. Use the arrow keys in menus and press **Enter** to confirm a choice.

Press **F1** or select **Keyboard shortcuts** to see the keys in the app. On macOS, open a file with **Command + O** and use **Control + Shift** for workspace and image navigation.

| Shortcut | Action |
|---|---|
| **Ctrl + O** or **Command + O** on macOS | Open an image |
| **Ctrl + Shift + 1**, **2**, **3**, **4** | Open Review, Studio, ELA comparison, or Practice, respectively |
| **Ctrl + Shift + I** | Focus the image so you can pan or inspect it with the arrows |
| **Ctrl + Shift + 0** | Fit the image |
| **Space** | Switch versions while a **Same spot** view is focused |

| Control | How to use it |
|---|---|
| **Histogram** | Tab to the level slider. **←/→** change the level by one and **Shift + ←/→** change it by ten. **Home/End** jump to 0 or 255. You can also type a level or click a bar. The percentage is the share of pixels at the selected level. |
| **Zoom (%)** and **Fit** | Type any full percent from 100 to 300. At 175, the image is 1.75 times its fitted size. **Fit** returns to 100. Focus the image area and use the arrows to move all zoomed views together. |
| **Show overlay** and **Opacity (%)** | Check **Show overlay**, then type a value or use the slider. At 0% you see the photo by itself. At 100% you see the full analysis layer. The control also fades copy-move boxes. |
| **Contrast magnifier** | Point at a seam or focus the input and use the arrows. Compare the same edge in the normal and high-contrast crops. Grain and regular edges can also stand out. [OpenCV local contrast](https://docs.opencv.org/4.10.0/d5/daf/tutorial_py_histogram_equalization.html) |
| **Magnifier and pixel inspector** | Focus the image area and move one pixel with the arrows. Hold **Shift** to move ten. You can also point at the picture. |
| **Level sweep** | Type the black and white points or use their sliders. The white point stays above the black point. |
| **Split view** and **Quad view** | Use Split for the main image and a result. Use Quad to check the same area across four views. |
| **JPEG A**, **JPEG B**, and **Compare** | Enter two test save qualities and refresh the ELA maps. Try 80 and 95. |
| **Save ELA PNG** | Save the input and both JPEG test maps, along with their settings and measurements. |

## Pick a tool

| Tool | What it does | How to use the result |
|---|---|---|
| **Error Level Analysis (ELA)** | Makes a new JPEG copy, compares it with the input, and lights up the pixels that changed most. JPEG A and B are two versions of that test. | Look for similar surfaces that respond differently. Check both qualities. Sharp edges and fine detail often glow. Opening a PNG or WebP also shows changes introduced by the first JPEG conversion. |
| **Copy-move · Features** | Looks for distinctive details, such as corners or textured marks, that appear in two places. | Follow each numbered A/B pair on the image. Try this first if you think a patch was moved, turned, or resized. Patterns such as brickwork can produce matches. |
| **Copy-move · Blocks** | Examines overlapping squares of pixels and looks for neighboring squares that repeat together somewhere else. | Try it for a region that looks copied straight across the photo. Compare with Features. Turning, resizing, or shifting a patch between the sampled positions can make Blocks miss it. |
| **Noise analysis** | Brings out fine-grained changes from pixel to pixel. Brighter colors show stronger differences. | Compare areas that look similarly smooth in the input. A change in grain can be a clue. Edges, hair, fabric, and JPEG compression can also brighten the map. |
| **Level sweep** | Stretches the brightness range between your black and white points so small differences become easier to see. | Move the points closer together around shadows or highlights and look for faint detail. Moving them too close flattens areas outside the chosen range to black or white. The saved file stays the same. |
| **Luminance gradient** | Highlights places where brightness changes quickly from one pixel to the next. | Look for contours, seams, and sudden changes in lighting. Normal object edges and shadows will also show up. |
| **Color components (PCA)** | Builds three grayscale views from different mixtures of the image's red, green, and blue values. The first shows the strongest variation. | Switch through components 1–3 to look for subtle color changes. Dark and light mean opposite ends of each color mixture. An almost uniform component can mean there's little variation left to show. |
| **Metadata** | Reads notes embedded in the file, such as camera details, the program that saved it, and location data. | If Software says Photoshop, a regular save can explain that note. Use **Show raw metadata** to read the stored fields directly. |
| **Histogram** | Counts how many pixels have each brightness or color level, from dark on the left to light on the right. | If brightness 128 shows 2% of image, 2 out of every 100 pixels have exactly that brightness. Use the chart to see how common a color or brightness is across the image. |
| **Magnifier and pixel inspector** | Enlarges a few pixels and shows the position and color of the selected one. | RGB 255, 0, 0 is pure red. Move over a seam to see whether the colors change quickly. The top-left pixel is x 0, y 0. Large images use a preview up to 1,200 pixels on the longest side. |
| **JPEG settings** | Shows how the source JPEG stores color detail and rounds off image detail. The rounding values are grouped into 8 × 8 tables. | Compare two versions of the same photo to see whether their encoding settings differ. The same settings can appear in unrelated files and can be produced by several applications. JPEG settings are available for JPEG files. |

The ELA panel shows **Mean**, the average change across the image, and **P95**, the change at or below which 95% of pixels fall. The time in milliseconds shows how long recompression and comparison took. In JPEG settings, **4:4:4** keeps full color resolution, **4:2:2** keeps less color detail horizontally, and **4:2:0** keeps less in both directions. Larger rounding values generally keep less of the corresponding detail.

Use the results as clues and compare them with the original image and any known versions. Images and embedded metadata are analyzed locally. [Pillow JPEG settings](https://pillow.readthedocs.io/en/stable/reference/JpegPresets.html) · [OpenCV brightness derivatives](https://docs.opencv.org/4.13.0/d2/d2c/tutorial_sobel_derivatives.html)

## Course tools

Open an image in **Forensics Studio** and look under **Course tools** in the **Tool** menu. Try the bundled **Controlled edit** first. In the notebook, section 14 uses the photo you selected earlier or one you enter in `course_image_path`.

![Electron displays gamma, histogram equalization, brightness masks, and the Fourier spectrum next to the input.](docs/electron-demo/course-tools.gif)

| Tool | What to try |
|---|---|
| **Tone and shadows** | Set **Gamma** to **0.65** and apply it to lift shadows. Set it to **1** to see the original brightness. **Equalize histogram** spreads out the brightness values and can bring out detail in low-contrast areas. The notebook plots the before and after histograms. |
| **Brightness mask** | Start with **Automatic (Otsu)** and check the cutoff printed below the preview. Try **Manual cutoff** to choose an exact level. Switch to **Local mean** if one part of the photo is in shadow. **Invert mask** selects the complementary pixels. **Close tiny gaps** fills small holes and joins nearby white areas. |
| **Fourier spectrum** | Patterns that repeat regularly can appear as bright pairs across the center. The distance from the center tells you how fast the pattern repeats. The spectrum summarizes the whole preview. It shows frequencies without locating the pattern on the original photo. Try the notebook's synthetic stripes to see a known pair. |

These previews can make ordinary shadows, fabric, and edges stand out too. The methods come from COM0418 Week 4 (gamma and histogram equalization), Weeks 6 and 7 (Fourier magnitude and periodic noise), and Week 10 (thresholding and morphological closing). The Fourier display uses log magnitude with the average brightness removed. The brightness mask reports the fraction of the preview shown in white.

## Design and method references

The side rail keeps file and workspace actions in the same place. Contextual controls stay next to the image or tool they affect. The shortcut dialog uses the standard Tab order and returns focus to the control you used before opening it. [Adobe Spectrum application frame](https://spectrum.adobe.com/page/application-frame/) · [W3C keyboard interface guidance](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)

Review compares the two existing copy-move detectors and merges pairs where both A/B boxes overlap. Pairs with agreement or at least 12 matching features that fit one geometric move are highlighted. Its grain check compares low-edge tiles with nearby tiles of similar brightness and marks adjacent tiles with noticeably different residual strength. Small isolated changes and areas with no good comparison can pass without a finding. JPEG save differences remain available in ELA as a separate visual check. [Christlein et al., copy-move evaluation](https://arxiv.org/abs/1208.3665) · [Mahdian and Saic, noise inconsistencies](https://library.utia.cas.cz/separaty/2009/ZOI/saic-using%20noise%20inconsistencies%20for%20blind%20image%20forensics.pdf) · [Bammey et al., forensic tool evaluation](https://openaccess.thecvf.com/content/WACV2022/papers/Bammey_Non-Semantic_Evaluation_of_Image_Forensics_Tools_Methodology_and_Database_WACV_2022_paper.pdf)

In a spot check of 20 published CG-1050 pairs, 15 originals and 15 edited images had weaker matches. None of those 40 files produced a priority finding on their own. Using the matched earlier files, the difference tool produced at least one change box for each pair. The bundled astronaut edit and the separate **City roofline** sample produced a priority match. These checks illustrate why access to an earlier copy matters, especially with subtle edits. [CG-1050 sample library](data/forensic-samples/README.md)

## Copy-move benchmark

Run `python -m image_spatter.benchmark_clones` from the repository root. The benchmark derives eight examples from the bundled astronaut photograph. It includes two clean controls, an intentionally repeating texture, and five images with a known copy. It counts a detection when the reported boxes each overlap their intended region by at least 20% by intersection over union. **Other pairs** counts any reported pairs that do not meet that test, including texture matches in the controls. Times are medians of three runs on the development VM.

| Example | Method | Found known copy | Other pairs | Median ms |
|---|---|---|---:|---:|
| Clean input | Features | — | 0 | 180.4 |
| Clean input | Blocks | — | 0 | 408.1 |
| Clean JPEG 65 | Features | — | 0 | 103.3 |
| Clean JPEG 65 | Blocks | — | 0 | 298.8 |
| Repeated pattern control | Features | — | 2 | 125.0 |
| Repeated pattern control | Blocks | — | 4 | 1148.1 |
| Straight copy | Features | Yes | 0 | 106.7 |
| Straight copy | Blocks | Yes | 0 | 340.4 |
| Straight copy, JPEG 65 | Features | Yes | 0 | 121.5 |
| Straight copy, JPEG 65 | Blocks | Yes | 0 | 311.5 |
| Copy shifted between grid positions | Features | Yes | 0 | 147.9 |
| Copy shifted between grid positions | Blocks | Missed | 2 | 482.6 |
| Copy rotated 18° | Features | Yes | 0 | 128.7 |
| Copy rotated 18° | Blocks | Missed | 0 | 337.2 |
| Copy scaled to 75% | Features | Yes | 0 | 108.1 |
| Copy scaled to 75% | Blocks | Missed | 0 | 328.8 |

Both methods found the straight copy, including after JPEG recompression. On these fixtures, Features also found the one-pixel shift, rotation, and resize. Both methods reported pairs on the repeating pattern, which demonstrates how real repetition can look like a copied patch. This benchmark uses one source photograph, so the times and outcomes describe these fixtures.

## V2 roadmap

This release covers the planned analysis tools, the comparison of two copy-move methods, and the linked Studio workspace. The project still has desktop workflow items for drag and drop, multiple tabs, and an analysis history. The longer-term ideas in the plan include presets, batch processing, saved sessions, a dashboard, PDF reports, and a challenge mode.
