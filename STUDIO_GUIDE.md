# Image Spatter Forensics Studio

Open an image or choose **Controlled edit** from the **Sample** menu. Switch **Workspace** to **Forensics Studio**, then pick a tool. The sample has a badge copied from the astronaut's suit into the top-right corner. Use it to see what each tool makes easier to spot.

![The Studio switches from the ELA comparison to four linked views, then tries the level sweep, histogram, JPEG settings, and pixel magnifier.](docs/electron-demo/studio-tools.gif)

## Control the views

| Control | What it does and when to use it |
|---|---|
| **Split view** | Puts the input next to the selected image map. Charts, JPEG settings, and the pixel magnifier appear beside the input. File tags appear below it. |
| **Quad view** | Adds companion analysis views so you can check the same area in several ways. For example, check whether a bright spot in ELA follows an edge in the noise map or sits in a pair of copy-move boxes. |
| **Zoom** and **Reset zoom** | Zoom in on a small area, then drag any view or use the arrow keys with the gallery focused. All views move together. Reset returns to the whole image. |
| **Show overlay** and **Opacity** | Blend a map with the photo to see exactly what it lines up with. The slider also fades copy-move boxes. |
| **JPEG A**, **JPEG B**, and **Compare** | Choose two test save qualities and refresh the ELA maps. Try 80 and 95 to start. Both settings use the same input file. |
| **Save ELA PNG** | Saves the input and both ELA maps, along with their settings and readings. The PNG contains only the ELA comparison. |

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
| **Metadata** | Reads notes embedded in the file, such as camera details, the program that saved it, and location data. | Choose **Highlighted fields only** to focus on camera and editing clues. Camera tags can survive edits. Editor tags can indicate an ordinary export. Sharing platforms may remove the notes entirely. |
| **Histogram** | Counts how many pixels have each brightness or color level, from dark on the left to light on the right. | Select a channel and hover over the graph or move the intensity slider. A tall bar means many pixels have that value. The chart counts the whole image and gives no location for a peak. |
| **Magnifier and pixel inspector** | Enlarges a small area around the pointer and shows the selected pixel's position and RGB values. | Hover over the input. Values range from 0 to 255. The top-left pixel is x 0, y 0. Coordinates and RGB values refer to the resized preview when the image is larger than 1,200 pixels along its longest side. |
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
