import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

from image_spatter.benchmark_clones import examples, score
from image_spatter.block_clones import detect_block_duplicates
from image_spatter.ela import read_image
from image_spatter.studio import analyze_workspace, channel_histograms, color_components


class StudioTests(unittest.TestCase):
    def test_copy_blocks_find_recompressed_straight_paste(self):
        path = Path(__file__).resolve().parents[1] / "data" / "astronaut.png"
        image, _ = read_image(path)
        fixtures = {name: (sample, known) for name, sample, known in examples(image)}
        control, _ = fixtures["Clean JPEG 65"]
        self.assertEqual(detect_block_duplicates(control), [])
        pasted, known = fixtures["Straight copy, JPEG 65"]
        found, _ = score(detect_block_duplicates(pasted), known)
        self.assertTrue(found)

    def test_histograms_count_pixels_in_rgb_order(self):
        image = np.array([[[21, 35, 140], [21, 35, 151]]], dtype=np.uint8)
        counts = channel_histograms(image)
        self.assertEqual([values.sum() for values in counts.values()], [2, 2, 2, 2])
        self.assertEqual(counts["Blue"][21], 2)
        self.assertEqual(counts["Red"][140], 1)

    def test_single_pixel_studio_image_and_non_jpeg(self):
        self.assertEqual(len(color_components(np.zeros((1, 1, 3), dtype=np.uint8))), 3)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "pixel.png"
            Image.new("RGB", (1, 1), (250, 20, 10)).save(path)
            result = analyze_workspace(path)
        self.assertIsNone(result["jpeg"])
        self.assertEqual(result["blockClones"], [])
        self.assertEqual(result["histograms"]["Red"][250], 1)
        self.assertEqual(len(result["components"]), 3)

    def test_jpeg_inspection_reports_file_tables(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "test.jpg"
            Image.new("RGB", (10, 10)).save(path, quality=85, subsampling=2, progressive=True)
            result = analyze_workspace(path)["jpeg"]
            with Image.open(path) as source:
                self.assertEqual(result["tables"], source.quantization)
        self.assertTrue(result["progressive"])
        self.assertEqual(result["sampling"], "4:2:0")
