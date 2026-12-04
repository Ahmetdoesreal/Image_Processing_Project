# 100 examples with three visible tool results

The desktop Sample Library, Practice, and Jupyter notebook share a [catalog of 100 edited photos](verified.json). Every featured photo shows the same edit in **Copy-move · Features**, **Copy-move · Blocks**, and **ELA**. [All 100 measurements and image links](THREE_TOOL_RESULTS.md)

Choose a photo in **Sample library**, or choose **Open in Review** from Practice. In the notebook, set `review_sample_id` to an ID from the results table. Each case displays one edited photo and three views of that same file. The dashed outline is the documented edit. The solid boxes and the heatmap are the tools' outputs.

| View | What to look for |
|---|---|
| **Features** | Boxes A and B contain distinctive details that repeat. Look for the same edge, pattern, or object in both boxes. |
| **Blocks** | Boxes A and B enclose small groups of pixels that repeat. This tool can point at a smaller part of the same copy. The A and B labels stay on the same sides as in Features. |
| **ELA · quality 80** | The pasted area reacts more strongly to a JPEG test save. Use the 0–5 color scale to see the patch light up, then read the mean inside the edit and in its immediate surroundings. |

## How the cases were checked

Image Spatter receives the edited file alone. The sample coordinates are used after detection to identify which returned feature pair and which block pair correspond to the edit and its source patch. The source patch is another area of the same photo. It is the A box in both matching views.

Each recorded result includes at least 12 matching features and 14 matching blocks. Both boxes from each tool must overlap their documented regions by more than 0.25 intersection over union. At JPEG quality 80, the pasted area must average at least 1.0 intensity level, at least 1.55 times its surrounding area, and at least 1.35 times the matching patch elsewhere in the edited image.

The catalog starts with the astronaut badge. Search by scene, difficulty, or sample ID. Difficulty refers to how clearly the tool views show the region. Start with [the astronaut badge](../../outputs/edited.jpg) or [the classroom photo](three-tool/cg-001.jpg).

## Where the photos came from

The catalog labels all 100 as controlled edits. The underlying photos are 99 distinct CG-1050 photographs and one NASA astronaut photograph. The edits were made for this project so the copied area is documented precisely. Sixty CG-1050 examples copy a patch with a different JPEG save history. The other 39 copy a patch and add light color grain. The astronaut entry is the badge experiment in the project notebook.

Maikol Castro, Dora Maria Ballesteros L, and Diego Renza created the source photos in CG-1050. The derived classroom images are distributed with attribution under CC BY 4.0. The results table records the original filename for each example. [CG-1050 at Mendeley Data](https://doi.org/10.17632/dk84bmnyw9.2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [NASA astronaut photo as distributed by scikit-image](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut)

## Research archive

The [100 paired CG-1050 research photos](library.json) are available separately through `python -m image_spatter.sample_library`. The original CG-1050 edited files, such as the [plant display](single-file/Im40_cm1.jpg), are useful for investigating individual methods. The plant display shows the same repeat in Features and Blocks. Its ELA contrast did not qualify for the three-tool catalog.

The archived Wikimedia tennis files are credited to rickydiver78 (Richard Thorpe) and Soerfm. [Earlier file and CC BY-SA 2.0 credit](https://commons.wikimedia.org/wiki/File:Caroline_Wozniacki_at_the_2006_Wimbledon_girls_final.jpg) · [Edited image and CC BY-SA 3.0 credit](https://commons.wikimedia.org/wiki/File:Carolinewozniacki2.png)
