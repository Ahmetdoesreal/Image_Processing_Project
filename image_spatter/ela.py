"""Shared image loading and JPEG Error Level Analysis (ELA)."""

import cv2
import numpy as np
from PIL import Image, ImageOps

MAX_PIXELS = 24_000_000
BYTE_MODES = {"1", "L", "LA", "P", "RGB", "RGBA", "CMYK", "YCbCr"}


def check_image_size(source):
    if source.width * source.height > MAX_PIXELS:
        raise ValueError("Choose an image no larger than 24 megapixels.")


def byte_grayscale(image):
    """Scale 16-bit and floating-point grayscale to 0-255 instead of clipping it.

    Pillow's own conversion clips these modes at 255, so a 16-bit PNG or TIFF
    would otherwise decode as an almost white image. A transparent grey key
    (PNG tRNS) is turned into an alpha band before scaling, so that only that
    exact value becomes transparent, not every value that rounds to the same byte.
    """
    if not (image.mode.startswith("I;16") or image.mode in {"I", "F"}):
        return image
    raw = np.asarray(image, dtype=np.float64)
    finite = raw[np.isfinite(raw)]
    low, high = (finite.min(), finite.max()) if finite.size else (0.0, 0.0)
    if image.mode.startswith("I;16"):
        values = raw / 257
    elif image.mode == "F" and low >= 0 and high <= 1:
        values = raw * 255  # Normalized floating-point brightness.
    elif low >= 0 and high <= 255:
        values = raw  # Already in byte range.
    elif image.mode == "I" and low >= 0 and high <= 65535:
        values = raw / 257  # 16-bit values stored in a 32-bit mode.
    else:
        # Other ranges (for example floats from 10 to 1000): stretch to 0-255.
        values = (raw - low) * (255 / (high - low)) if high > low else raw * 0
    values = np.nan_to_num(values, nan=0, posinf=255, neginf=0)
    gray = Image.fromarray(np.rint(np.clip(values, 0, 255)).astype(np.uint8), "L")
    key = image.info.get("transparency")
    if isinstance(key, (int, float)) and not isinstance(key, bool):
        alpha = np.where(raw == key, 0, 255).astype(np.uint8)
        return Image.merge("LA", (gray, Image.fromarray(alpha, "L")))
    return gray


def decode_notes(source):
    """Describe conversions that change how the input is shown and analyzed."""
    notes = []
    if source.mode.startswith("I;16") or source.mode in {"I", "F"}:
        notes.append("High bit depth scaled to 8 bits")
    if "A" in source.getbands() or "transparency" in source.info:
        notes.append("Transparent areas placed on white")
    return notes


def oriented_rgb(source, *, require_byte_mode=False):
    """Return oriented RGB pixels and whether transparency was flattened."""
    image = ImageOps.exif_transpose(source)
    if require_byte_mode and image.mode not in BYTE_MODES:
        raise ValueError("Use an 8-bit image.")
    image = byte_grayscale(image)
    transparent = "A" in image.getbands() or "transparency" in image.info
    if transparent:
        rgba = image.convert("RGBA")
        image = Image.alpha_composite(Image.new("RGBA", rgba.size, "white"), rgba)
    return np.asarray(image.convert("RGB")), transparent


def decode_image(source):
    """Decode an open Pillow image as oriented, 8-bit BGR."""
    check_image_size(source)
    pixels, _ = oriented_rgb(source)
    return cv2.cvtColor(pixels, cv2.COLOR_RGB2BGR)


def read_image(path):
    with Image.open(path) as source:
        return decode_image(source), source.format


def jpeg_roundtrip(image, quality):
    if type(quality) is not int or not 1 <= quality <= 100:
        raise ValueError("JPEG quality must be an integer between 1 and 100.")
    success, encoded = cv2.imencode(".jpg", image, [cv2.IMWRITE_JPEG_QUALITY, quality])
    if not success:
        raise OSError("Could not encode the JPEG.")
    decoded = cv2.imdecode(encoded, cv2.IMREAD_COLOR)
    if decoded is None:
        raise OSError("Could not decode the recompressed JPEG.")
    return decoded


def ela_channel_sum(image, quality):
    # Three uint8 differences sum to at most 765, which fits in uint16.
    difference = cv2.absdiff(image, jpeg_roundtrip(image, quality))
    return difference.sum(axis=2, dtype=np.uint16)


def calculate_ela(image, quality):
    """Return the mean absolute difference across BGR channels for each pixel."""
    return ela_channel_sum(image, quality) / 3


def example_ela_levels(difference, regions):
    """Measure JPEG save differences inside one documented edit and nearby."""
    height, width = difference.shape

    def bounds(region):
        x, y, w, h = region
        left = min(width - 1, round(x * width))
        top = min(height - 1, round(y * height))
        return left, top, min(width, max(left + 1, round((x + w) * width))), min(
            height, max(top + 1, round((y + h) * height))
        )

    boxes = [bounds(region) for region in regions]
    means = []
    for left, top, right, bottom in boxes:
        inset = int(min(right - left, bottom - top) * 0.08)
        means.append(float(difference[top + inset:bottom - inset, left + inset:right - inset].mean() / 3))

    left, top, right, bottom = boxes[1]
    margin = max(1, round(min(width, height) * 0.045))
    edit = difference[top:bottom, left:right]
    context = difference[max(0, top - margin):bottom + margin, max(0, left - margin):right + margin]
    surrounding_pixels = context.size - edit.size
    surrounding_mean = ((int(context.sum()) - int(edit.sum())) / (3 * surrounding_pixels)
                        if surrounding_pixels else None)
    return {"sourceMean": means[0], "editMean": means[1], "nearbyMean": surrounding_mean}
