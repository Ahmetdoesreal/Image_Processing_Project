"""Preview the course's tone, thresholding, and Fourier operations."""

import argparse
import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from .ela import read_image
from .previews import png_data, preview


def equalization_table(brightness):
    """Map each brightness level using the image's cumulative histogram."""
    counts = np.bincount(brightness.ravel(), minlength=256)
    cumulative = counts.cumsum()
    first_count = counts[counts > 0][0]
    if first_count == brightness.size:
        return np.arange(256, dtype=np.uint8)
    scaled = (cumulative - first_count) * 255 / (brightness.size - first_count)
    return np.rint(np.clip(scaled, 0, 255)).astype(np.uint8)


def adjust_tone(image, mode="gamma", gamma=0.65):
    """Change brightness while keeping the color channels used for tint."""
    if mode not in {"gamma", "equalize"}:
        raise ValueError("Choose Gamma or Equalize histogram.")
    if not isinstance(gamma, (float, int)) or not math.isfinite(gamma) or not 0.25 <= gamma <= 4:
        raise ValueError("Gamma must be between 0.25 and 4.")
    if mode == "gamma" and gamma == 1:
        return image.copy()
    luminance = cv2.cvtColor(image, cv2.COLOR_BGR2YCrCb)
    channel = luminance[:, :, 0].copy()
    if mode == "gamma":
        values = np.arange(256) / 255
        table = np.rint(255 * values ** gamma).astype(np.uint8)
    else:
        table = equalization_table(channel)
        if np.array_equal(table, np.arange(256)):
            return image.copy()
    luminance[:, :, 0] = cv2.LUT(channel, table)
    return cv2.cvtColor(luminance, cv2.COLOR_YCrCb2BGR)


def brightness_mask(image, mode="otsu", cutoff=128, invert=False, close_gaps=False):
    """Select bright or dark pixels using a fixed or neighborhood cutoff."""
    if mode not in {"manual", "otsu", "local"}:
        raise ValueError("Choose Manual, Otsu, or Local mean.")
    if type(cutoff) is not int or not 0 <= cutoff <= 255:
        raise ValueError("Brightness cutoff must be a whole number from 0 to 255.")
    if type(invert) is not bool or type(close_gaps) is not bool:
        raise ValueError("Mask options must be true or false.")

    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    if mode == "local":
        # A small margin keeps uniform parts of the neighborhood clear.
        mask = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_MEAN_C,
                                     cv2.THRESH_BINARY, 31, -5)
        selected_cutoff = None
    else:
        method = cv2.THRESH_BINARY
        if mode == "otsu":
            method |= cv2.THRESH_OTSU
        selected_cutoff, mask = cv2.threshold(gray, cutoff, 255, method)
        selected_cutoff = int(selected_cutoff)
    if invert:
        mask = cv2.bitwise_not(mask)
    if close_gaps:
        kernel = np.ones((3, 3), np.uint8)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
    return mask, selected_cutoff


def fourier_spectrum(image):
    """Show centered log magnitude after removing the average brightness."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(np.float32)
    gray -= gray.mean(dtype=np.float64)
    frequency = np.fft.fftshift(np.fft.fft2(gray))
    magnitude = np.log1p(np.abs(frequency))
    strongest = magnitude.max()
    if strongest == 0:
        return np.zeros(gray.shape, np.uint8)
    return np.rint(magnitude * (255 / strongest)).astype(np.uint8)


def analyze_course_tool(path, tool, settings):
    image, _ = read_image(path)
    small = preview(image)
    if tool == "tone":
        output = adjust_tone(small, **settings)
        return {"preview": png_data(output)}
    if tool == "mask":
        mask, cutoff = brightness_mask(small, **settings)
        return {"preview": png_data(mask), "cutoff": cutoff,
                "coverage": 100 * np.count_nonzero(mask) / mask.size}
    if tool == "spectrum":
        return {"preview": png_data(fourier_spectrum(small)), "width": small.shape[1], "height": small.shape[0]}
    raise ValueError("Unknown course tool.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path)
    parser.add_argument("tool", choices=("tone", "mask", "spectrum"))
    parser.add_argument("settings", type=json.loads)
    args = parser.parse_args()
    try:
        print(json.dumps(analyze_course_tool(args.image, args.tool, args.settings), allow_nan=False))
    except (OSError, TypeError, ValueError, cv2.error, Image.DecompressionBombError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1) from error
