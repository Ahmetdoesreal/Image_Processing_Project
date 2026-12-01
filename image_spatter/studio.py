"""Additional analysis tools for the Image Spatter Studio workspace."""

import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, JpegImagePlugin

from .block_clones import detect_block_duplicates
from .ela import decode_image
from .previews import png_data, preview


def channel_histograms(image):
    """Count displayed 8-bit intensity levels across the full decoded image."""
    blue, green, red = cv2.split(image)
    brightness = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    channels = {"Red": red, "Green": green, "Blue": blue, "Brightness": brightness}
    histograms = {}
    for name, channel in channels.items():
        # Flatten the pixel grid so each value contributes to one of the 256 bins.
        histograms[name] = np.bincount(channel.ravel(), minlength=256)
    return histograms


def luminance_gradient(image):
    """Show the strength of local brightness changes using Sobel derivatives."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    horizontal = cv2.Sobel(gray, cv2.CV_32F, 1, 0)
    vertical = cv2.Sobel(gray, cv2.CV_32F, 0, 1)
    return cv2.convertScaleAbs(cv2.magnitude(horizontal, vertical), alpha=0.25)


def color_components(image):
    """Project colors onto axes of decreasing variation, scaled for display."""
    # PCA works on one row of three color values per pixel.
    pixels = image.reshape(-1, 3).astype(np.float32)
    mean, vectors = cv2.PCACompute(pixels, mean=None)
    projected = cv2.PCAProject(pixels, mean, vectors)
    maps = []
    for values in projected.T:
        # Stretch the middle 98% so a few extreme pixels do not darken the rest.
        low, high = np.percentile(values, [1, 99])
        if high - low < 0.001:
            maps.append(np.zeros(image.shape[:2], np.uint8))
            continue
        scaled = np.clip((values - low) * (255 / (high - low)), 0, 255)
        maps.append(np.rint(scaled).astype(np.uint8).reshape(image.shape[:2]))
    # Tiny images may have fewer than three components.
    while len(maps) < 3:
        maps.append(np.zeros(image.shape[:2], np.uint8))
    return maps


def jpeg_settings(source):
    """Read actual JPEG compression settings before decoding the image."""
    if source.format != "JPEG":
        return None
    sampling = JpegImagePlugin.get_sampling(source)
    label = {0: "4:4:4", 1: "4:2:2", 2: "4:2:0"}.get(sampling, "Other or unspecified")
    if source.mode == "L":
        label = "Grayscale"
    return {
        "sampling": label,
        "progressive": bool(source.info.get("progressive")),
        "tables": source.quantization,
    }


def analyze_workspace(path, include_block_clones=True):
    with Image.open(path) as source:
        jpeg = jpeg_settings(source)
        image = decode_image(source)
    small = preview(image)
    result = {
        "gradient": png_data(luminance_gradient(small)),
        "components": [png_data(component) for component in color_components(small)],
        "histograms": {name: counts.tolist() for name, counts in channel_histograms(image).items()},
        "jpeg": jpeg,
    }
    if include_block_clones:
        result["blockClones"] = detect_block_duplicates(image)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path)
    parser.add_argument("--skip-block-clones", action="store_true")
    args = parser.parse_args()
    try:
        print(json.dumps(analyze_workspace(args.image, not args.skip_block_clones), allow_nan=False))
    except (OSError, ValueError, cv2.error, Image.DecompressionBombError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1) from error
