# Published image-editing examples

Select **Start practice** for hints and matching close-ups, beginning with the astronaut badge. The desktop app’s **Sample** menu groups eight published edited images by how easily the change can be seen. Inspect the image first, then open **Forensics Studio → Compare with earlier copy → Use sample original**. In **Quad view**, the earlier version appears beside the difference map. Dark areas stayed similar. The brightest spots changed the most.

The categories are a visual judgment made after viewing each edited image and checking it against the earlier version. They describe the visibility of the edit, and a subtle edit can still leave a software tag in the file.

## Download the 100-pair library

Run `./run.sh --install-samples` on macOS or Linux, or `.\run.cmd --install-samples` on Windows. Then start the app with `./run.sh` or `.\run.cmd`. The installer needs Python and curl. It downloads about 330 MB into `data/forensic-samples/library/` and keeps finished files when you run it again. Each edited JPEG is paired with an earlier file of the same dimensions. The selection contains 25 examples per operation, using the four categories in the CG-1050 paper. [CG-1050 dataset and license](https://data.mendeley.com/datasets/dk84bmnyw9/2)

Choose **Sample → Large changes · CG-1050** to start with seven cases chosen by checking the images side by side. The other library photos appear by editing method. In Forensics Studio, choose **Compare with earlier copy → Use sample original** for any pair. To learn the controls first, use **Start practice** with the guided astronaut example.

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
