"""Prepare matching close-ups and contrast previews for visual inspection."""

import argparse
import json
import math
import sys
from pathlib import Path

import cv2
from PIL import Image

from .ela import read_image
from .previews import png_data, preview


def guided_closeups(image_path, before_path, box):
    """Crop both versions around the same known change at native resolution."""
    left, top, right, bottom = box
    if not (0 <= left < right <= 1 and 0 <= top < bottom <= 1):
        raise ValueError("The practice region is outside the image.")

    after, _ = read_image(image_path)
    before, _ = read_image(before_path)
    if after.shape != before.shape:
        raise ValueError("The two practice files must have the same dimensions.")

    height, width = after.shape[:2]
    # Leave enough surrounding detail for the reader to recognize the area.
    margin_x = max(0.03, (right - left) * 0.25)
    margin_y = max(0.03, (bottom - top) * 0.25)
    start_x = math.floor(max(0, left - margin_x) * width)
    start_y = math.floor(max(0, top - margin_y) * height)
    end_x = math.ceil(min(1, right + margin_x) * width)
    end_y = math.ceil(min(1, bottom + margin_y) * height)
    before_crop = preview(before[start_y:end_y, start_x:end_x])
    after_crop = preview(after[start_y:end_y, start_x:end_x])
    overview = preview(after)
    return {
        "before": png_data(before_crop),
        "after": png_data(after_crop),
        "overview": png_data(overview),
        "overviewRatio": overview.shape[1] / overview.shape[0],
        "cropRatio": after_crop.shape[1] / after_crop.shape[0],
    }


def contrast_preview(image_path):
    """Increase local light/dark contrast while keeping the color channels."""
    image, _ = read_image(image_path)
    lab = cv2.cvtColor(preview(image), cv2.COLOR_BGR2LAB)
    lightness, green_red, blue_yellow = cv2.split(lab)
    equalizer = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = cv2.merge((equalizer.apply(lightness), green_red, blue_yellow))
    return png_data(cv2.cvtColor(enhanced, cv2.COLOR_LAB2BGR))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    subparsers = parser.add_subparsers(dest="mode", required=True)
    practice = subparsers.add_parser("practice")
    practice.add_argument("image", type=Path)
    practice.add_argument("before", type=Path)
    practice.add_argument("box", type=float, nargs=4)
    contrast = subparsers.add_parser("contrast")
    contrast.add_argument("image", type=Path)
    args = parser.parse_args()

    try:
        if args.mode == "practice":
            result = guided_closeups(args.image, args.before, args.box)
        else:
            result = contrast_preview(args.image)
        print(json.dumps(result))
    except (OSError, ValueError, cv2.error, Image.DecompressionBombError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1) from error
