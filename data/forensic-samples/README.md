# Verified single-image examples

The desktop Sample Library, Practice, and Jupyter notebook use [one catalog](verified.json). Search by scene, edit type, difficulty, or tool. Each example opens its edited file and shows the documented region with a dashed outline. The outline comes from a publisher mask or a known teaching edit. Numbered boxes and heatmaps come from Image Spatter.

In Practice, select **Open in Review** to run the tools on the photo. In Jupyter, set `review_sample_id` to the ID in the table and run **Automatic findings**. All files are included with the project.

## What to look for

| ID | Example | Difficulty | Tool and visible result |
|---|---|---|---|
| `edited` | [Controlled edit · Astronaut badge](../../outputs/edited.jpg) | Easy | **Features and Blocks** both mark the badge on the suit and its copy in front of the rocket. Switch methods to see the matched outlines. |
| `cg-053-cm1` | [Repeated traffic by the arena](single-file/Im53_cm1.jpg) | Easy | **Features** matches cars and rail details in two wide roadway boxes. A car in the documented repeat sits inside the dashed outline. |
| `cg-040-cm1` | [Repeated leaves on a shop display](single-file/Im40_cm1.jpg) | Easy | **Features and Blocks** identify the repeat above and below the middle shelf. Blocks outlines a smaller group of leaves with the same displacement. |
| `cg-050-cm1` | [Doubled planting bed by the tractor](single-file/Im50_cm1.jpg) | Easy | **Features** traces two long strips of plants with matching gaps and leaf shapes. |
| `cg-024` | [Double street lamp above the trees](single-file/Im24_cmfr1.jpg) | Easy | **ELA** traces both lamp heads and their arms on the 0–5 scale. At quality 80, the masked lamp gives about four times the mean response of the surrounding area. |
| `cg-067-cm1` | [Bus repeated behind the railing](single-file/Im67_cm1.jpg) | Moderate | **Features** matches the bus profile and rail details in two places. The result includes roadway around the bus. |
| `cg-041` | [Tower above the houses](single-file/Im41_cmfr1.jpg) | Moderate | **ELA** brings out the tower against the sky at quality 80 on the 0–5 scale. The mean response in the edit mask was about thirteen times the response nearby. |
| `sky-grain` | [Sky grain](single-file/sky-grain-demo.png) | Moderate | **Noise analysis** highlights extra speckles in the upper-right sky. Compare the marked area with the surrounding sky. |
| `cg-046` | [Dog crossing in front of the vendors](single-file/Im46_cmfr1.jpg) | Moderate | **ELA** at quality 80 shows the outline of the pasted dog's back and legs against the road. |
| `cg-028-cm1` | [Grass patch beside the park path](single-file/Im28_cm1.jpg) | Subtle | **Blocks** finds a small section of repeated grass near the path. One of the patches covers part of the area where a person was removed. |
| `mural-jpeg` | [Mural JPEG history](single-file/local-jpeg-history.jpg) | Subtle | **ELA** at quality 80 shows a square on the mural with a different JPEG save history. |
| `cg-020` | [Rider on the checkerboard plaza](single-file/Im20_cmfr1.jpg) | Subtle | **ELA** at quality 80 on the 0–5 scale shows the shape of the pasted rider and wheels among the paving lines. Select **Zoom to edit**. |

## Sources and verification

The published photos are unchanged edited JPEGs from CG-1050 version 2 by Maikol Castro, Dora Maria Ballesteros L, and Diego Renza. The authors describe the Photoshop edits and their masks in the paper. Measurements of the edited region were made after running the tool with just the edited file. For masks with a white page border, coordinates were aligned to the photo area inside the border. [CG-1050 dataset](https://doi.org/10.17632/dk84bmnyw9.2) · [Paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6909131/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

**Sky grain** adds a patch of grain to CG-1050 `Im_79.jpg`. **Mural JPEG history** gives part of CG-1050 `Im_57.jpg` a different JPEG save history. The astronaut patch is the controlled experiment from the [project notebook](../../Image_Spatter_Demo.ipynb).

CoMoFoD 028 offers an additional example for academic research. Features matches the repeated flowers and leaves, and Blocks matches a smaller patch inside the same repeat. The published files are available separately under the authors’ release terms. [Edited photo](https://www.vcl.fer.hr/comofod/slike/028_F.png) · [Mask](https://www.vcl.fer.hr/comofod/slike/028_B.png) · [Dataset and citation](https://www.vcl.fer.hr/comofod/comofod.html) · [Terms](https://www.vcl.fer.hr/comofod/release_agreemen.html)

## Research archive

The [100-pair research manifest](library.json) can be downloaded with `python -m image_spatter.sample_library` for independent experiments. The launcher’s `--install-samples` option checks the verified teaching files that come with the project.

The archived Wikimedia tennis files are credited to rickydiver78 (Richard Thorpe) and Soerfm. [Original photo and CC BY-SA 2.0 credit](https://commons.wikimedia.org/wiki/File:Caroline_Wozniacki_at_the_2006_Wimbledon_girls_final.jpg) · [Edited image and CC BY-SA 3.0 credit](https://commons.wikimedia.org/wiki/File:Carolinewozniacki2.png)
