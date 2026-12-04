import tempfile
import unittest
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, PngImagePlugin

from image_spatter.__main__ import analyze
from image_spatter.duplicates import detect_duplicates
from image_spatter.ela import read_image
from image_spatter.metadata import read_metadata
from image_spatter.noise import NOISE_DISPLAY_MAX, noise_map
from image_spatter.review import review_signals

ROOT = Path(__file__).resolve().parents[1]


class CopyMoveTests(unittest.TestCase):
    def test_controlled_copy_is_localized(self):
        original, _ = read_image(ROOT / "outputs/control.jpg")
        edited, _ = read_image(ROOT / "outputs/edited.jpg")
        self.assertEqual(detect_duplicates(original), [])
        pair, = detect_duplicates(edited)
        self.assertGreaterEqual(pair["matches"], 7)
        centers = {(round(x + w / 2, 1), round(y + h / 2, 1)) for x, y, w, h in pair["regions"]}
        self.assertEqual(centers, {(0.3, 0.7), (0.8, 0.2)})

    def test_rotated_paste_is_localized(self):
        source, _ = read_image(ROOT / "data/astronaut.png")
        patch = source[40:190, 140:290]
        matrix = cv2.getRotationMatrix2D((75, 75), 15, 0.92)
        moved = cv2.warpAffine(patch, matrix, (150, 150), borderMode=cv2.BORDER_REFLECT)
        image = np.full((400, 580, 3), 128, dtype=np.uint8)
        image[40:190, 50:200] = patch
        image[210:360, 340:490] = moved
        strongest = max(detect_duplicates(image), key=lambda candidate: candidate["matches"])
        centers = sorted((x + w / 2, y + h / 2) for x, y, w, h in strongest["regions"])
        np.testing.assert_allclose(centers, [(125 / 580, 115 / 400), (415 / 580, 285 / 400)], atol=0.06)

    def test_flat_or_very_small_image_has_no_matches(self):
        for shape in ((28, 120, 3), (140, 140, 3)):
            self.assertEqual(detect_duplicates(np.zeros(shape, dtype=np.uint8)), [])


class NoiseTests(unittest.TestCase):
    def test_noisy_patch_exceeds_the_smooth_background(self):
        clean = np.full((192, 288, 3), 128, dtype=np.uint8)
        self.assertLess(noise_map(clean).max(), 1e-4)
        noisy = clean.copy()
        rng = np.random.default_rng(42)
        patch = np.clip(np.rint(128 + rng.normal(0, 12, (96, 104))), 0, 255).astype(np.uint8)
        noisy[48:144, 92:196] = patch[..., None]
        values = noise_map(noisy)
        self.assertEqual(values.shape, clean.shape[:2])
        self.assertTrue(np.isfinite(values).all())
        self.assertGreater(np.median(values[60:130, 105:185]), 8)
        self.assertLess(np.median(values[60:130, 15:75]), 1e-4)

    def test_review_localizes_higher_and_lower_grain_without_marking_uniform_grain(self):
        rng = np.random.default_rng(863)
        patch = np.s_[136:238, 204:306]
        strong = rng.normal(0, 12, (480, 640))
        weak = rng.normal(0, 2, (480, 640))

        def findings(values):
            gray = np.clip(np.rint(126 + values), 0, 255).astype(np.uint8)
            image = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
            return review_signals(image, [], [], {"fields": []}, noise_map(image))["findings"]

        self.assertEqual(findings(strong), [])
        shadow = weak.copy()
        shadow[:, :320] -= 60
        self.assertEqual(findings(shadow), [])
        for background, changed, direction in ((weak, strong, "more"), (strong, weak, "less")):
            with self.subTest(direction=direction):
                values = background.copy()
                values[patch] = changed[patch]
                finding, = findings(values)
                self.assertEqual(finding["direction"], direction)
                (x, y, w, h), = finding["regions"]
                self.assertAlmostEqual((x + w / 2) * 640, 255, delta=20)
                self.assertAlmostEqual((y + h / 2) * 480, 187, delta=20)


class ReviewTests(unittest.TestCase):
    def test_verified_example_reports_both_matches_and_local_ela(self):
        source = [130 / 512, 340 / 512, 80 / 512, 80 / 512]
        edit = [390 / 512, 40 / 512, 80 / 512, 80 / 512]
        report = analyze(ROOT / "outputs/edited.jpg", (80, 95), (source, edit))
        self.assertGreater(report["examplePairs"]["features"]["matches"], 12)
        self.assertGreater(report["examplePairs"]["blocks"]["matches"], 12)
        levels = report["results"][0]["exampleLevels"]
        self.assertGreater(levels["editMean"], 2 * levels["nearbyMean"])
        self.assertGreater(levels["editMean"], levels["sourceMean"])

    def test_unconfirmed_block_matches_do_not_become_priority_findings(self):
        image = np.zeros((192, 288, 3), np.uint8)
        pair = {"regions": [[0.2, 0.2, 0.2, 0.2], [0.6, 0.6, 0.2, 0.2]], "matches": 34}
        review = review_signals(image, [], [pair], {"fields": []}, noise_map(image))
        self.assertEqual(review["findings"], [])
        self.assertEqual(review["weakerMatches"], [
            {"kind": "repeat", "tool": "blocks", "regions": pair["regions"], "agreement": False},
        ])

    def test_controlled_edit_agreement_is_one_finding_and_control_is_empty(self):
        control = analyze(ROOT / "outputs/control.jpg", (80, 95))
        edited = analyze(ROOT / "outputs/edited.jpg", (80, 95))
        self.assertEqual(control["review"]["findings"], [])
        finding, = edited["review"]["findings"]
        self.assertEqual(finding["kind"], "repeat")
        self.assertTrue(finding["agreement"])
        self.assertEqual(finding["regions"], edited["duplicates"][0]["regions"])
        self.assertCountEqual(finding["blockRegions"], edited["blockClones"][0]["regions"])

    def test_agreement_accepts_a_small_shared_patch_with_the_same_shift(self):
        image = np.zeros((192, 288, 3), np.uint8)
        feature = {"regions": [[0.1, 0.2, 0.2, 0.2], [0.6, 0.4, 0.2, 0.2]], "matches": 11}
        block = {"regions": [[0.65, 0.45, 0.04, 0.04], [0.15, 0.25, 0.04, 0.04]], "matches": 20}
        unrelated = {"regions": [[0.65, 0.51, 0.04, 0.04], [0.15, 0.23, 0.04, 0.04]], "matches": 18}
        nearby = {"regions": [[0.42, 0.45, 0.04, 0.04], [0.06, 0.25, 0.04, 0.04]], "matches": 17}
        report = review_signals(image, [feature], [unrelated, block, nearby],
                                {"fields": []}, noise_map(image))
        finding, = report["findings"]
        self.assertTrue(finding["agreement"])
        self.assertEqual(finding["blockRegions"], block["regions"][::-1])
        self.assertEqual([match["regions"] for match in report["weakerMatches"]],
                         [unrelated["regions"], nearby["regions"]])


class MetadataTests(unittest.TestCase):
    def test_camera_and_editor_clues_can_both_be_present(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture.jpg"
            exif = Image.Exif()
            exif[271] = "Example Camera Co."
            exif[272] = "Example DSLR"
            exif[305] = "Adobe Photoshop 27"
            exif[36867] = "2026:11:27 10:00:00"
            Image.new("RGB", (50, 50)).save(path, exif=exif)
            response = analyze(path, (80, 95))
            fields = {field["name"]: field for field in response["metadata"]["fields"]}
            self.assertEqual(fields["Make"]["flag"], "Camera information")
            self.assertEqual(fields["Model"]["flag"], "Camera information")
            self.assertEqual(fields["Software"]["flag"], "Known editor")
            self.assertEqual(fields["DateTimeOriginal"]["flag"], "Capture / creation time")
            self.assertEqual(len(response["results"]), 2)
            self.assertEqual(response["duplicates"], [])
            self.assertEqual(response["review"]["findings"], [])
            self.assertEqual(response["review"]["notes"], [
                {"kind": "editor", "tool": "metadata", "field": fields["Software"]},
            ])
            self.assertEqual(response["noise"]["displayMax"], NOISE_DISPLAY_MAX)
            self.assertLess(response["noise"]["p95"], 1e-4)
            self.assertTrue(response["noise"]["heatmap"].startswith("data:image/png;base64,"))

    def test_ordinary_software_and_missing_fields(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture.png"
            image = Image.new("RGB", (50, 50))
            image.save(path)
            with Image.open(path) as source:
                self.assertEqual(read_metadata(source)["fields"], [])

            text = PngImagePlugin.PngInfo()
            text.add_text("Software", "Scanva camera firmware")
            text.add_text("Description", "Photoshop appears only in this caption.")
            image.save(path, pnginfo=text)
            with Image.open(path) as source:
                source.load()
                rows = {field["name"]: field["flag"] for field in read_metadata(source)["fields"]}
                self.assertEqual(rows, {"Software": "Software tag", "Description": None})

    def test_xmp_distinguishes_an_edit_from_a_save_event(self):
        packet = """<x:xmpmeta xmlns:x="adobe:ns:meta/">
          <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
            <rdf:Description xmlns:xmpMM="http://ns.adobe.com/xap/1.0/mm/"
              xmlns:stEvt="http://ns.adobe.com/xap/1.0/sType/ResourceEvent#">
              <xmpMM:History><rdf:Seq>
                <rdf:li rdf:parseType="Resource"><stEvt:action>saved</stEvt:action>
                  <stEvt:softwareAgent>GIMP 3</stEvt:softwareAgent></rdf:li>
                <rdf:li rdf:parseType="Resource"><stEvt:action>cropped</stEvt:action></rdf:li>
              </rdf:Seq></xmpMM:History>
            </rdf:Description>
          </rdf:RDF>
        </x:xmpmeta>"""
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "history.png"
            pnginfo = PngImagePlugin.PngInfo()
            pnginfo.add_itxt("XML:com.adobe.xmp", packet)
            Image.new("RGB", (50, 50)).save(path, pnginfo=pnginfo)
            with Image.open(path) as image:
                image.load()
                flags = {row["value"]: row["flag"] for row in read_metadata(image)["fields"]}
            self.assertEqual(flags["GIMP 3"], "Known editor")
            self.assertEqual(flags["saved"], "Save history")
            self.assertEqual(flags["cropped"], "Edit history")
