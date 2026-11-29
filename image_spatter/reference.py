"""Compare the opened image to an earlier copy at the same pixel size."""

import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from .ela import read_image
from .previews import png_data, preview

VISIBLE_CHANGE = 16
DISPLAY_MAX = 64


def compare_reference(input_path, reference_path):
    image, _ = read_image(input_path)
    reference, _ = read_image(reference_path)
    if image.shape != reference.shape:
        raise ValueError("Both images must have the same width and height. Choose an earlier copy at the same size.")

    # For each pixel use the largest change among its three color values.
    differences = cv2.absdiff(image, reference).max(axis=2)
    display = np.minimum(preview(differences), DISPLAY_MAX)
    intensity = np.rint(display * (255 / DISPLAY_MAX)).astype(np.uint8)
    heatmap = cv2.applyColorMap(intensity, cv2.COLORMAP_INFERNO)
    return {
        "name": reference_path.name,
        "totalPixels": int(differences.size),
        "changedPixels": int(np.count_nonzero(differences)),
        "largerChangePixels": int(np.count_nonzero(differences >= VISIBLE_CHANGE)),
        "largerChangeLevel": VISIBLE_CHANGE,
        "preview": png_data(preview(reference)),
        "heatmap": png_data(heatmap),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path)
    parser.add_argument("reference", type=Path)
    args = parser.parse_args()
    try:
        print(json.dumps(compare_reference(args.image, args.reference), allow_nan=False))
    except (OSError, ValueError, cv2.error, Image.DecompressionBombError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1) from error
