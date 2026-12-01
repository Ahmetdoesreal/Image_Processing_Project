"""Emit Image Spatter comparison previews and measurements as JSON."""

import argparse
import json
import sys
from pathlib import Path
from time import perf_counter

import cv2
import numpy as np
from PIL import Image

from .block_clones import detect_block_duplicates
from .duplicates import detect_duplicates
from .ela import decode_image, ela_channel_sum
from .metadata import read_metadata
from .noise import NOISE_DISPLAY_MAX, noise_map
from .previews import png_data, preview
from .review import review_signals

DISPLAY_MAX = 20


def noise_preview(values):
    median, p95 = np.percentile(values, (50, 95))
    clipped = np.minimum(preview(values), NOISE_DISPLAY_MAX)
    intensity = np.rint(clipped * (255 / NOISE_DISPLAY_MAX)).astype(np.uint8)
    heatmap = cv2.applyColorMap(intensity, cv2.COLORMAP_VIRIDIS)
    return {
        "median": float(median),
        "p95": float(p95),
        "displayMax": NOISE_DISPLAY_MAX,
        "heatmap": png_data(heatmap),
    }


def analyze(path, qualities):
    with Image.open(path) as source:
        source_format = source.format
        image = decode_image(source)
        metadata = read_metadata(source)
    height, width = image.shape[:2]
    results = []
    for quality in qualities:
        start = perf_counter()
        difference = ela_channel_sum(image, quality)
        elapsed_ms = (perf_counter() - start) * 1000
        # There are 766 possible sums from 0 through 765. Count the pixels
        # at each sum to find P95 without sorting every pixel.
        histogram = np.bincount(difference.ravel(), minlength=766)
        rank = int(np.ceil(0.95 * difference.size))
        cumulative_counts = np.cumsum(histogram)
        p95 = np.searchsorted(cumulative_counts, rank) / 3
        scaled = np.minimum(preview(difference), 3 * DISPLAY_MAX)
        intensity = np.round(scaled * (255 / (3 * DISPLAY_MAX))).astype(np.uint8)
        heatmap = cv2.applyColorMap(intensity, cv2.COLORMAP_INFERNO)
        results.append({
            "quality": quality,
            "mean": float(difference.mean() / 3),
            "p95": float(p95),
            "elapsedMs": elapsed_ms,
            "heatmap": png_data(heatmap),
        })

    features = detect_duplicates(image)
    blocks = detect_block_duplicates(image)
    residual = noise_map(image)
    return {
        "name": path.name,
        "format": source_format,
        "width": width,
        "height": height,
        "preview": png_data(preview(image)),
        "results": results,
        "duplicates": features,
        "blockClones": blocks,
        "noise": noise_preview(residual),
        "metadata": metadata,
        "review": review_signals(image, features, blocks, metadata, residual),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path)
    parser.add_argument("qualities", type=int, nargs=2)
    args = parser.parse_args()
    try:
        print(json.dumps(analyze(args.image, args.qualities), allow_nan=False))
    except (OSError, ValueError, cv2.error, Image.DecompressionBombError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1) from error
