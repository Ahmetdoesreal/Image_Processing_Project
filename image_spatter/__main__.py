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
from .ela import decode_image, decode_notes, ela_channel_sum, example_ela_levels
from .metadata import read_metadata
from .noise import NOISE_DISPLAY_MAX, noise_map
from .previews import color_heatmap, png_data, preview
from .regions import example_pair
from .review import review_signals

DISPLAY_MAX = 20
DETAIL_DISPLAY_MAX = 5


def noise_preview(values):
    median, p95 = np.percentile(values, (50, 95))
    return {
        "median": float(median),
        "p95": float(p95),
        "displayMax": NOISE_DISPLAY_MAX,
        "heatmap": color_heatmap(preview(values), NOISE_DISPLAY_MAX, cv2.COLORMAP_VIRIDIS),
    }


def analyze(path, qualities, example_regions=None):
    with Image.open(path) as source:
        source_format = source.format
        notes = decode_notes(source)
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
        visible_difference = preview(difference)
        results.append({
            "quality": quality,
            "mean": float(difference.mean() / 3),
            "p95": float(p95),
            "elapsedMs": elapsed_ms,
            "heatmap": color_heatmap(visible_difference, 3 * DISPLAY_MAX, cv2.COLORMAP_INFERNO),
            "detailHeatmap": color_heatmap(visible_difference, 3 * DETAIL_DISPLAY_MAX, cv2.COLORMAP_INFERNO),
        })
        if example_regions is not None:
            results[-1]["exampleLevels"] = example_ela_levels(difference, example_regions)

    features = detect_duplicates(image)
    blocks = detect_block_duplicates(image)
    residual = noise_map(image)
    report = {
        "name": path.name,
        "format": source_format,
        "width": width,
        "height": height,
        "decodeNotes": notes,
        "preview": png_data(preview(image)),
        "results": results,
        "duplicates": features,
        "blockClones": blocks,
        "noise": noise_preview(residual),
        "metadata": metadata,
        "review": review_signals(image, features, blocks, metadata, residual),
    }
    if example_regions is not None:
        source, edit = example_regions
        report["examplePairs"] = {
            "features": example_pair(features, source, edit),
            "blocks": example_pair(blocks, source, edit),
        }
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path)
    parser.add_argument("qualities", type=int, nargs=2)
    parser.add_argument("--example-regions", type=float, nargs=8,
                        help="source and edited boxes as normalized x, y, width, height")
    args = parser.parse_args()
    regions = None
    if args.example_regions:
        regions = (args.example_regions[:4], args.example_regions[4:])
        for x, y, width, height in regions:
            if not (0 <= x and 0 <= y and 0 < width <= 1 - x + 1e-6 and 0 < height <= 1 - y + 1e-6):
                parser.error("example boxes must be inside the photo")
    try:
        print(json.dumps(analyze(args.image, args.qualities, regions), allow_nan=False))
    except (OSError, ValueError, cv2.error, Image.DecompressionBombError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1) from error
