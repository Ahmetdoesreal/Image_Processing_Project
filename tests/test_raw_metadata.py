import tempfile
import unittest
from pathlib import Path

from PIL import Image, PngImagePlugin

from image_spatter.raw_metadata import read_raw_metadata


class RawMetadataTests(unittest.TestCase):
    def test_exif_shows_the_tag_id_and_uninterpreted_value(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "tags.jpg"
            exif = Image.Exif()
            exif[271] = "Test camera"
            exif[305] = "GIMP"
            Image.new("RGB", (10, 10)).save(path, exif=exif)
            raw = read_raw_metadata(path)

        self.assertIn("0x010F  Make = Test camera", raw)
        self.assertIn("0x0131  Software = GIMP", raw)
        self.assertNotIn("Known editor", raw)

    def test_png_keeps_the_xmp_packet_and_marks_shortened_text(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "tags.png"
            metadata = PngImagePlugin.PngInfo()
            xmp = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><label>Test</label></x:xmpmeta>'
            metadata.add_itxt("XML:com.adobe.xmp", xmp)
            metadata.add_text("Comment", "a" * 5000)
            Image.new("RGB", (10, 10)).save(path, pnginfo=metadata)
            raw = read_raw_metadata(path)

        self.assertIn("XMP packet\n" + xmp, raw)
        self.assertIn("PNG text · Comment = ", raw)
        self.assertIn("[value shortened]", raw)
        self.assertNotIn("a" * 5000, raw)

    def test_file_without_embedded_metadata(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "clean.png"
            Image.new("RGB", (1, 1)).save(path)
            raw = read_raw_metadata(path)

        self.assertIn("No embedded metadata found.", raw)
