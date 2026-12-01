# Image Spatter Forensics Studio

Open an image or choose **Controlled edit** from **Sample**, then switch **Workspace** to **Forensics Studio**. The studio starts at **Edit clues**. The sample has a badge copied from the astronaut’s suit to the top-right corner.

![The Studio marks a copied badge, compares it with an earlier file, and demonstrates keyboard controls and raw metadata.](docs/electron-demo/studio-tools.gif)

## Start with practice

Select **Start practice** in the app. The first exercise shows a badge pasted in front of a rocket. **Show hint** dims the rest of the photo and points to the affected area. **Reveal change** enlarges that area in both files and explains what to look for. Choose **Same spot** and use **Space** on the focused photo, or click **Show Before** or **Show After**. Each switch keeps the exact same crop in view.

![Practice opens the astronaut example, outlines the changed region, and switches between matching close-ups of the rocket and the pasted badge.](docs/electron-demo/practice.gif)

With the 100-pair library installed, six more guided lessons appear automatically. Try **Park lights** for an added pole or **Playground fence** for a patch that hides part of the wire fence. **Tower by the road** and **Shop ceiling** show brightness or color edits while the objects stay in place. The **Show hint** outlines in these lessons were checked against both source photos.

Use **Next** to progress from clearly visible changes to small edits such as the door in **Mountain town** and the blurred step edges in **Church courtyard**. **Back to analysis** returns to your open image.

## Inspect a possible edit

1. Look at **Edit clues**. Start with the marked pair, if present. When both copy-move tests agree, the view gives that pair the labels **1A** and **1B**. Look at both boxes. Two identical windows or logos can turn up in these tests.
2. If you have a trusted earlier file, choose **Compare with earlier copy**, then **Choose earlier image**. The images need the same size and framing. Black in the map means the colors match. Yellow marks the largest changes. A JPEG save can make tiny changes across the image. The readout also counts pixels that changed by at least 16 color levels on a scale of 0–255. This is a way to separate larger differences from small ones. For **Controlled edit** or a published sample, select **Use sample original**. Choose **Same spot** to switch versions while keeping your zoom and position.
3. Use **Read file notes** to check whether the file names an editor or records a processing step. **Show raw metadata** switches to the file’s stored fields and values, including tag IDs and available XMP text. Large values and binary fields show a preview. The file can contain private details such as location, so check the raw view before sharing a screenshot. [Pillow image format metadata](https://pillow.readthedocs.io/en/stable/handbook/image-file-formats.html)

## Try a published edit

The **Sample** menu includes **Hard to spot**, **Noticeable**, and **Obvious** groups. Pick a scene and look at it before opening the answer. Select **Compare with earlier copy → Use sample original** to see the earlier file and the difference map. [Sample list, answers, and test results](data/forensic-samples/README.md)

## Use the keyboard and enter exact values

Use **Tab** to move forward through controls and **Shift + Tab** to move back. Press **Space** on buttons and checkboxes. Use the arrow keys in menus and press **Enter** to confirm a choice.

| Control | How to use it |
|---|---|
| **Histogram** | Tab to the level slider. **←/→** change the level by one and **Shift + ←/→** change it by ten. **Home/End** jump to 0 or 255. You can also type a level or click a bar. The percentage is the share of pixels at the selected level. |
| **Zoom (%)** and **Fit** | Type any full percent from 100 to 300. At 175, the image is 1.75 times its fitted size. **Fit** returns to 100. Focus the image area and use the arrows to move all zoomed views together. |
| **Show overlay** and **Opacity (%)** | Check **Show overlay**, then type a value or use the slider. At 0% you see the photo by itself. At 100% you see the full analysis layer. The control also fades copy-move boxes. |
| **Contrast magnifier** | Shows the selected area normally and with nearby light and dark differences amplified. | Point at a seam or focus the input and use the arrows. Compare the same edge in both crops. Grain and regular edges can also stand out. [OpenCV local contrast](https://docs.opencv.org/4.10.0/d5/daf/tutorial_py_histogram_equalization.html) |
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
