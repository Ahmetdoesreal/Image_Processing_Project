"""Find repeated, translated texture using overlapping image blocks."""

from collections import defaultdict

import cv2
import numpy as np

from .duplicates import MAX_PAIRS, _separate

BLOCK = 16
STEP = 4
MAX_EDGE = 640
MIN_BLOCKS = 8


def detect_block_duplicates(image):
    """Return normalized region pairs supported by a group of similar blocks."""
    height, width = image.shape[:2]
    scale = min(1, MAX_EDGE / max(height, width))
    if min(height, width) * scale < 2 * BLOCK:
        return []
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    if scale < 1:
        gray = cv2.resize(gray, (round(width * scale), round(height * scale)), interpolation=cv2.INTER_AREA)
    height, width = gray.shape
    blocks = np.lib.stride_tricks.sliding_window_view(gray, (BLOCK, BLOCK))[::STEP, ::STEP]
    grid_height, grid_width = blocks.shape[:2]
    # Ignore smooth blocks, which tend to match other ordinary flat areas.
    texture = cv2.Laplacian(gray, cv2.CV_32F)
    energy = cv2.boxFilter(texture ** 2, -1, (BLOCK, BLOCK), anchor=(0, 0))
    valid = energy[:height - BLOCK + 1:STEP, :width - BLOCK + 1:STEP] > 120
    rows, columns = np.nonzero(valid)
    if len(rows) < 2 * MIN_BLOCKS:
        return []
    tiles = blocks[rows, columns].astype(np.float32)
    descriptors = np.stack([cv2.dct(tile)[:5, :5].ravel() for tile in tiles])
    descriptors[:, 0] *= 0.25
    descriptors /= BLOCK
    locations = np.column_stack((columns, rows))
    index = cv2.flann_Index(descriptors, dict(algorithm=1, trees=4))
    neighbors, distances = index.knnSearch(descriptors, 5, params=dict(checks=32))
    groups = defaultdict(set)
    # Count only blocks whose pixels also agree and whose offset connects distant regions.
    for first, (nearby, errors) in enumerate(zip(neighbors, distances)):
        for second, error in zip(nearby, errors):
            if second < 0 or first == second or error > 45:
                continue
            left, right = sorted((first, int(second)))
            dx, dy = locations[right] - locations[left]
            if max(abs(dx), abs(dy)) < 2 * BLOCK // STEP:
                continue
            if np.abs(tiles[left] - tiles[right]).mean() <= 5:
                groups[int(dx), int(dy)].add(left)

    ranked = []
    for (dx, dy), matches in groups.items():
        if len(matches) < MIN_BLOCKS:
            continue
        grid = np.zeros((grid_height, grid_width), np.uint8)
        x, y = locations[sorted(matches)].T
        grid[y, x] = 1
        count, _, stats, _ = cv2.connectedComponentsWithStats(grid)
        for x, y, w, h, size in stats[1:count]:
            if size < MIN_BLOCKS or min(w, h) < 2:
                continue
            region_width = ((w - 1) * STEP + BLOCK) / width
            region_height = ((h - 1) * STEP + BLOCK) / height
            regions = [
                [x * STEP / width, y * STEP / height, region_width, region_height],
                [(x + dx) * STEP / width, (y + dy) * STEP / height, region_width, region_height],
            ]
            if _separate(*regions):
                ranked.append({"regions": regions, "matches": int(size)})
    ranked.sort(key=lambda pair: pair["matches"], reverse=True)
    pairs = []
    for pair in ranked:
        if len(pairs) == MAX_PAIRS:
            break
        first, second = pair["regions"]
        if any(
            (not _separate(first, a) and not _separate(second, b))
            or (not _separate(first, b) and not _separate(second, a))
            for a, b in (item["regions"] for item in pairs)
        ):
            continue
        pairs.append(pair)
    return pairs
