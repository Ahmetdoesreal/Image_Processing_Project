# Published image-editing examples

Search the **Sample library** by scene, edit type, file name, or ID. The eight bundled published edits retain their visual difficulty labels in the table below. You can also type `hard to spot`, `noticeable`, or `obvious` to find them. The difficulty labels describe how visible the edit is to a viewer.

## Single-image demos

These examples appear in the **Single-image demos** category on a fresh installation. Each check uses the one file it opens. A difficulty badge identifies annotated examples. When one opens, a dashed box and short explanation show the documented edit while Image Spatter runs. The numbered boxes show the tool's own results.

| Sample | Tool | Where to look |
|---|---|---|
| **Controlled edit** | Review or ELA at quality 80 | Review shows two matching badges. The recompression map makes the pasted patch visible. |
| **Street traffic · CG-072** | Review | Two cars in the left lanes share the same reflections and grille. The feature matcher returns 15 consistent matches. |
| **City roofline · CG-100** | Review | Two regions on the tower facade yield 23 feature matches. The plaza's paving also produces weaker matches. |
| **Repeated traffic by the arena** | Copy-move · Features | Compare the cars and rail in the two wide boxes. |
| **Bus repeated behind the railing** | Copy-move · Features | Look for a bus profile that appears in two places along the street. |
| **Grass patch beside the park path** | Copy-move · Blocks | Compare two small areas of grass near the path. One covers a removed person. Look under **Weaker matches** for this pair. |
| **Tower above the houses** | ELA at quality 80 · 0–5 scale | Look for the shape above the roof, just right of the street light. The published edit region has about 13 times the mean ELA response of the adjacent area. |
| **Sky grain** | Review and Noise analysis | The marked box covers a patch with added grain in the upper sky. |
| **Mural JPEG history** | ELA at quality 80 | The square on the right-hand mural has about 3.5 times the mean response of its surrounding band. |

The files `single-file/Im72_cm2.jpg`, `Im100_cm3.jpg`, `Im53_cm1.jpg`, `Im67_cm1.jpg`, `Im28_cm1.jpg`, and `Im41_cmfr1.jpg` retain the published edited JPEGs. The annotated published examples use the publisher's masks to outline the documented edit. In `single-file/sky-grain-demo.png`, grain was added to a region of CG-1050 `Im_79.jpg`. In `single-file/local-jpeg-history.jpg`, a square from CG-1050 `Im_57.jpg` was given a different JPEG compression history. Both are controlled teaching edits. The original CG-1050 images are credited below.

For the three annotated copy-move cases, the publisher's masks include a white frame around the image. The outline coordinates use the 768 × 576 image area inside that frame.

## Download the 100-pair library

Run `./run.sh --install-samples` on macOS or Linux, or `.\run.cmd --install-samples` on Windows. Then start the app with `./run.sh` or `.\run.cmd`. The installer needs Python and curl. It downloads about 330 MB into `data/forensic-samples/library/` and keeps finished files when you run it again. Each edited JPEG is paired with an earlier file of the same dimensions. The selection contains 25 examples per operation, using the four categories in the CG-1050 paper. [CG-1050 dataset and license](https://data.mendeley.com/datasets/dk84bmnyw9/2)

After installation, the extra samples appear under **Copy-move**, **Cut-paste**, **Retouching**, or **Color and tone**. Each title names a visible scene, such as **Bicycle by the park wall** or **Mall balconies and atrium**. Search by the title, the broader scene (such as `park`), or the original sample ID (such as `CG-099`). Search for `large changes` to find the seven cases with more visible changes. For a paired sample, choose **Compare with earlier copy → Use sample original** to inspect its earlier file. Use **Start practice** for the guided astronaut example.

**Start practice** also adds six lessons when their library pairs are installed. Each outlines one checked region and compares close-ups of that region from both files.

| Practice photo | Library ID | What to watch for |
|---|---|---|
| Park lights | CG-028 | An extra pole in front of the trees |
| Playground fence | CG-034 | A solid diagonal shape covering the wire fence |
| City roofline | CG-100 | A taller wall on the rectangular building |
| Street under a bridge | CG-057 | The bridge reaching farther down over the skyline |
| Tower by the road | CG-079 | A darker building on the right |
| Shop ceiling | CG-003 | A lighter ceiling with less brown color |

## Cases and answers

| Difficulty | Sample | What changed | Earlier file | Edited file |
|---|---|---|---|---|
| Hard to spot | Church courtyard | Small cracks were retouched near the lower-right part of the scene. Compare the two files to find the affected surface. | [Im_4.jpg](cg1050/Im_4.jpg) | [Im4_r1.jpg](cg1050/Im4_r1.jpg) |
| Hard to spot | Park path | The bicycle at the lower right was removed. The grass and tree make the altered part look plausible. | [Im_2.jpg](cg1050/Im_2.jpg) | [Im2_cm1.jpg](cg1050/Im2_cm1.jpg) |
| Hard to spot | Mountain town | A door was pasted into a building near the center. The surrounding buildings disguise the change at first glance. | [Im_12.jpg](cg1050/Im_12.jpg) | [Im12_cmfr1.jpg](cg1050/Im12_cmfr1.jpg) |
| Noticeable | Hilltop church | The church tower was removed. The roof still looks plausible on its own, and the missing landmark stands out beside the earlier picture. | [Im_10.jpg](cg1050/Im_10.jpg) | [Im10_cm1.jpg](cg1050/Im10_cm1.jpg) |
| Noticeable | Rooftop skyline | A dark building was pasted onto the upper-right skyline. Check where it meets the original roof. | [Im_22.jpg](cg1050/Im_22.jpg) | [Im22_cmfr1.jpg](cg1050/Im22_cmfr1.jpg) |
| Obvious | Park wall | A large rectangular patch covers the graffiti on the left wall. The bicycle at lower right was also removed. This uses the same earlier photo as Park path. | [Im_2.jpg](cg1050/Im_2.jpg) | [Im2_cm2.jpg](cg1050/Im2_cm2.jpg) |
| Obvious | Overcast street | The sky was darkened sharply along the ridge and roofline. The changed area spans the top of the image. | [Im_13.jpg](cg1050/Im_13.jpg) | [Im13_col1.jpg](cg1050/Im13_col1.jpg) |
| Obvious | Tennis return | The background was strongly blurred and the player has a poster-like look. Look at the racket edge and the flat patches of color on the player. | [Wimbledon photo](commons/wimbledon.jpg) | [Photoshop extraction example](commons/wimbledon-extracted.png) |

## What the Studio reported

These measurements used JPEG test qualities 80 and 95. **Feature pairs** counts pairs of matching details and **Block pairs** counts groups of matching squares. A pair can be an ordinary repeated pattern. The table counts reports without scoring whether the boxes cover the edit. **Pixels changed by at least 16 levels** counts locations where red, green, or blue changed by at least 16 out of 255 in the comparison with the earlier file. A small percentage can still correspond to a meaningful edit.

| Sample | Feature pairs | Block pairs | Editor tag | Pixels changed by at least 16 levels |
|---|---:|---:|---|---:|
| Church courtyard | 0 | 4 | Adobe Photoshop CS6 (Windows) | 0.23% |
| Park path | 0 | 4 | Adobe Photoshop CS6 (Windows) | 1.21% |
| Mountain town | 0 | 4 | Adobe Photoshop CS6 (Windows) | 0.33% |
| Hilltop church | 0 | 0 | Adobe Photoshop CS6 (Windows) | 0.83% |
| Rooftop skyline | 0 | 4 | Adobe Photoshop CS6 (Windows) | 4.09% |
| Park wall | 0 | 4 | Adobe Photoshop CS6 (Windows) | 7.35% |
| Overcast street | 0 | 4 | Adobe Photoshop CS6 (Windows) | 20.62% |
| Tennis return | 0 | 0 | Adobe ImageReady | 67.41% |

Hilltop church is a useful example of the limits of single-file analysis. Both copy-move methods returned zero pairs, and the comparison with the earlier file shows the missing tower. Tennis return shows how a prominent change can be outside what the copy-move tools look for.

## Sources and image licenses

- **CG-1050, version 2** by Maikol Castro, Dora Maria Ballesteros L, and Diego Renza, Universidad Militar Nueva Granada. The authors report preparing the edits in Adobe Photoshop. The JPEGs in `cg1050/` are unchanged files from the publisher’s downloads, and the cases are identified by their source filenames. [Dataset and CC BY 4.0 license](https://data.mendeley.com/datasets/dk84bmnyw9/2) · [Accompanying paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6909131/) · [CC BY 4.0 terms](https://creativecommons.org/licenses/by/4.0/)
- **Tennis return** uses a photograph by rickydiver78 (Richard Thorpe) and a Photoshop extraction example by Soerfm. The earlier file is the same-size Wikimedia version credited to Thorpe and adjusted by Soerfm for brightness, sharpness, and crop. Both downloaded files retain their source bytes, with shorter filenames for the app. [Earlier file, CC BY-SA 2.0](https://commons.wikimedia.org/wiki/File:Caroline_Wozniacki_at_the_2006_Wimbledon_girls_final.jpg) · [Extraction example, CC BY-SA 3.0](https://commons.wikimedia.org/wiki/File:Carolinewozniacki2.png) · [CC BY-SA 2.0 terms](https://creativecommons.org/licenses/by-sa/2.0/) · [CC BY-SA 3.0 terms](https://creativecommons.org/licenses/by-sa/3.0/)

The notebook uses resized previews and adds difference maps. The CG-1050 comparison is shared under CC BY 4.0 and the Tennis return comparison under CC BY-SA 3.0, with the image credits above.

## Try a second copy-move example

CoMoFoD 028 shows a patch of leaves and violet flowers repeated in the same photo. Open the edited PNG in Review and switch **Show boxes from** between Features and Blocks. In our check, Features matched 31 details across the two flower patches and Blocks matched 20 smaller patches inside that same repeat. Use the publisher’s mask afterward to check where the repeat is documented. [Edited photo](https://www.vcl.fer.hr/comofod/slike/028_F.png) · [Mask](https://www.vcl.fer.hr/comofod/slike/028_B.png)

D. Tralić, I. Zupancic, S. Grgic and M. Grgic created CoMoFoD for academic and scientific research. The publisher hosts the files under its own release terms. [CoMoFoD dataset and citation](https://www.vcl.fer.hr/comofod/comofod.html) · [Release terms](https://www.vcl.fer.hr/comofod/release_agreemen.html)
