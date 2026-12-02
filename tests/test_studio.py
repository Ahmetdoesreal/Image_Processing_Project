import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

from image_spatter.benchmark_clones import examples, score
from image_spatter.block_clones import detect_block_duplicates
from image_spatter.course_tools import adjust_tone, brightness_mask, fourier_spectrum
from image_spatter.ela import read_image
from image_spatter.studio import analyze_workspace, channel_histograms, color_components


class StudioTests(unittest.TestCase):
    def test_gamma_lifts_shadows_and_equalization_spreads_tones(self):
        gray = np.array([[0, 25, 100, 255]], dtype=np.uint8)
        image = np.repeat(gray[:, :, None], 3, axis=2)
        np.testing.assert_array_equal(adjust_tone(image, gamma=1), image)
        lifted = adjust_tone(image, gamma=0.5)
        self.assertGreater(lifted[0, 1, 0], 25)
        self.assertEqual(lifted[0, 3, 0], 255)

        dim = np.repeat(np.array([[30, 30, 60, 90]], dtype=np.uint8)[:, :, None], 3, axis=2)
        np.testing.assert_array_equal(adjust_tone(dim, "equalize")[0, :, 0], [0, 0, 128, 255])
        flat = np.full((4, 4, 3), 30, np.uint8)
        np.testing.assert_array_equal(adjust_tone(flat, "equalize"), flat)

    def test_mask_cutoff_local_selection_and_cleanup(self):
        gray = np.full((60, 120), 40, np.uint8)
        gray[:, 60:] = 140
        gray[25:30, 25:30] = 72
        gray[25:30, 85:90] = 172
        photo = np.repeat(gray[:, :, None], 3, axis=2)
        manual, cutoff = brightness_mask(photo, "manual", 100)
        self.assertEqual(cutoff, 100)
        self.assertEqual(manual[27, 27], 0)
        local, cutoff = brightness_mask(photo, "local")
        self.assertIsNone(cutoff)
        self.assertEqual((local[27, 27], local[27, 87], local[10, 10]), (255, 255, 0))
        inverted, _ = brightness_mask(photo, "local", invert=True)
        np.testing.assert_array_equal(inverted, 255 - local)

        hole = np.full((9, 9, 3), 200, np.uint8)
        hole[4, 4] = 0
        closed, cutoff = brightness_mask(hole, "otsu", close_gaps=True)
        self.assertEqual(cutoff, 0)
        self.assertEqual(closed[4, 4], 255)

    def test_frequency_spectrum_places_repeating_stripes_at_two_peaks(self):
        x = np.arange(64)
        line = np.rint(125 + 24 * np.cos(2 * np.pi * x / 8)).astype(np.uint8)
        image = np.broadcast_to(line[None, :, None], (64, 64, 3))
        spectrum = fourier_spectrum(image)
        self.assertEqual(spectrum.shape, (64, 64))
        self.assertEqual({tuple(point) for point in np.argwhere(spectrum == 255)}, {(32, 24), (32, 40)})
        self.assertEqual(fourier_spectrum(np.full((10, 11, 3), 25, np.uint8)).max(), 0)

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
