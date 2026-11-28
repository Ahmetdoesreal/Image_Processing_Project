"""Compare Studio copy-move methods on reproducible copies with known locations."""

import argparse
from pathlib import Path
from statistics import median
from time import perf_counter

import cv2
import numpy as np

from .block_clones import detect_block_duplicates
from .duplicates import detect_duplicates
from .ela import jpeg_roundtrip, read_image


def examples(image):
    """Yield a control and controlled copies derived from the 512 × 512 sample."""
    height, width = image.shape[:2]
    x, y, size = 150, 45, 96
    left, top = 322, 289
    patch = image[y:y + size, x:x + size]
    original = [x / width, y / height, size / width, size / height]

    yield "Clean input", image, None
    yield "Clean JPEG 65", jpeg_roundtrip(image, 65), None
    yield "Repeated pattern control", np.tile(image[64:192, 96:224], (4, 4, 1)), None
    for name, angle, scale, offset, quality in [
        ("Straight copy", 0, 1, 0, None),
        ("Straight copy, JPEG 65", 0, 1, 0, 65),
        ("Copy shifted between grid positions", 0, 1, 1, None),
        ("Copy rotated 18°", 18, 1, 0, None),
        ("Copy scaled to 75%", 0, 0.75, 0, None),
    ]:
        transform = cv2.getRotationMatrix2D((size / 2, size / 2), angle, scale)
        transformed = cv2.warpAffine(patch, transform, (size, size))
        mask = cv2.warpAffine(
            np.ones((size, size), np.uint8), transform, (size, size), flags=cv2.INTER_NEAREST,
        ).astype(bool)
        edited = image.copy()
        pasted = edited[top:top + size, left + offset:left + offset + size]
        pasted[mask] = transformed[mask]
        bx, by, bw, bh = cv2.boundingRect(mask.astype(np.uint8))
        copied = [(left + offset + bx) / width, (top + by) / height, bw / width, bh / height]
        yield name, edited if quality is None else jpeg_roundtrip(edited, quality), (original, copied)


def iou(first, second):
    ax, ay, aw, ah = first
    bx, by, bw, bh = second
    overlap = max(0, min(ax + aw, bx + bw) - max(ax, bx)) * max(0, min(ay + ah, by + bh) - max(ay, by))
    return overlap / (aw * ah + bw * bh - overlap)


def score(pairs, known):
    if known is None:
        return None, len(pairs)
    original, copied = known
    found = sum(
        max(min(iou(a, original), iou(b, copied)), min(iou(b, original), iou(a, copied))) >= 0.2
        for a, b in (pair["regions"] for pair in pairs)
    )
    return bool(found), len(pairs) - found


def benchmark(image, repeats=3):
    for case, sample, known in examples(image):
        for name, detector in [("Features", detect_duplicates), ("Blocks", detect_block_duplicates)]:
            times = []
            for _ in range(repeats):
                start = perf_counter()
                pairs = detector(sample)
                times.append((perf_counter() - start) * 1000)
            found, other = score(pairs, known)
            yield case, name, found, other, median(times)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repeats", type=int, default=3)
    args = parser.parse_args()
    if args.repeats < 1:
        parser.error("--repeats must be positive")
    astronaut, _ = read_image(Path(__file__).resolve().parents[1] / "data" / "astronaut.png")
    print("| Example | Method | Found known copy | Other pairs | Median ms |")
    print("|---|---|---|---:|---:|")
    for example, method, found, other, elapsed in benchmark(astronaut, args.repeats):
        outcome = "—" if found is None else ("Yes" if found else "Missed")
        print(f"| {example} | {method} | {outcome} | {other} | {elapsed:.1f} |")
