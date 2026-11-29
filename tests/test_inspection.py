import base64
import tempfile
import unittest
from io import BytesIO
from pathlib import Path

from PIL import Image

from image_spatter.inspection import contrast_preview, guided_closeups


def decode_png(url):
    return Image.open(BytesIO(base64.b64decode(url.split(",", 1)[1])))


class InspectionTests(unittest.TestCase):
    def test_closeups_keep_a_change_near_the_edge_in_both_frames(self):
        with tempfile.TemporaryDirectory() as folder:
            before = Path(folder) / "before.png"
            after = Path(folder) / "after.png"
            image = Image.new("RGB", (100, 60))
            image.save(before)
            image.putpixel((99, 59), (220, 0, 0))
            image.save(after)
            result = guided_closeups(after, before, (0.9, 0.9, 1, 1))

        with decode_png(result["before"]) as before_crop, decode_png(result["after"]) as after_crop:
            self.assertEqual(before_crop.size, after_crop.size)
            corner = (after_crop.width - 1, after_crop.height - 1)
            self.assertEqual(before_crop.getpixel(corner), (0, 0, 0))
            self.assertEqual(after_crop.getpixel(corner), (220, 0, 0))
            self.assertLess(after_crop.width, 100)

    def test_contrast_preview_keeps_the_dimensions_and_changes_tones(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "image.png"
            image = Image.new("RGB", (64, 64), (64, 64, 64))
            image.save(path)
            result = contrast_preview(path)

        with decode_png(result) as enhanced:
            self.assertEqual(enhanced.size, (64, 64))
            self.assertNotEqual(enhanced.getpixel((32, 32)), image.getpixel((32, 32)))
