import tempfile
import unittest
from pathlib import Path

from PIL import Image

from image_spatter.reference import compare_reference


class ReferenceTests(unittest.TestCase):
    def test_counts_small_and_large_pixel_changes(self):
        with tempfile.TemporaryDirectory() as folder:
            original = Path(folder) / "original.png"
            edited = Path(folder) / "edited.png"
            image = Image.new("RGB", (4, 4))
            image.save(original)
            image.putpixel((1, 0), (0, 15, 0))
            image.putpixel((1, 1), (0, 0, 16))
            image.save(edited)
            result = compare_reference(edited, original)

        self.assertEqual(result["totalPixels"], 16)
        self.assertEqual(result["changedPixels"], 2)
        self.assertEqual(result["largerChangePixels"], 1)
        self.assertTrue(result["heatmap"].startswith("data:image/png;base64,"))

    def test_matches_identical_images_and_rejects_different_sizes(self):
        with tempfile.TemporaryDirectory() as folder:
            first = Path(folder) / "first.png"
            second = Path(folder) / "second.png"
            Image.new("RGB", (10, 10)).save(first)
            Image.new("RGB", (20, 10)).save(second)

            self.assertEqual(compare_reference(first, first)["changedPixels"], 0)
            with self.assertRaisesRegex(ValueError, "same width and height"):
                compare_reference(first, second)

    def test_groups_visible_changes_and_skips_isolated_pixels(self):
        with tempfile.TemporaryDirectory() as folder:
            original = Path(folder) / "original.png"
            edited = Path(folder) / "edited.png"
            image = Image.new("RGB", (100, 100))
            image.save(original)
            image.paste((240, 40, 0), (25, 40, 45, 55))
            image.putpixel((75, 75), (255, 255, 255))
            image.save(edited)
            result = compare_reference(edited, original)

        self.assertEqual(result["regions"], [[0.25, 0.4, 0.2, 0.15]])
