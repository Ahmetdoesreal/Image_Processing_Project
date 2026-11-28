"""Find repeated, translated texture using overlapping image blocks."""

from collections import defaultdict

import cv2
import numpy as np

from .duplicates import MAX_PAIRS, regions_are_separate

BLOCK = 16
STEP = 4
MAX_EDGE = 640
MIN_BLOCKS = 8
MIN_TEXTURE_ENERGY = 120
MAX_DESCRIPTOR_DISTANCE_SQUARED = 45
MAX_MEAN_PIXEL_DIFFERENCE = 5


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
    # Reject flat blocks by measuring changes in brightness inside each block.
    texture = cv2.Laplacian(gray, cv2.CV_32F)
    energy = cv2.boxFilter(texture ** 2, -1, (BLOCK, BLOCK), anchor=(0, 0))
    block_energy = energy[:height - BLOCK + 1:STEP, :width - BLOCK + 1:STEP]
    rows, columns = np.nonzero(block_energy > MIN_TEXTURE_ENERGY)
    if len(rows) < 2 * MIN_BLOCKS:
        return []

    tiles = blocks[rows, columns].astype(np.float32)
    locations = np.column_stack((columns, rows))
    groups = _group_matching_blocks(tiles, locations)
    return _find_region_pairs(groups, locations, blocks.shape[:2], width, height)


def _group_matching_blocks(tiles, locations):
    """Collect matching blocks by their shared horizontal and vertical shift."""
    # Keep low-frequency DCT coefficients as a compact description of each tile.
    descriptors = np.stack([cv2.dct(tile)[:5, :5].ravel() for tile in tiles])
    descriptors[:, 0] *= 0.25  # Give mean brightness less weight than texture.
    descriptors /= BLOCK
    index = cv2.flann_Index(descriptors, dict(algorithm=1, trees=4))
    neighbors, distances = index.knnSearch(descriptors, 5, params=dict(checks=32))
    groups = defaultdict(set)
    for first, (nearby, errors) in enumerate(zip(neighbors, distances)):
        for second, error in zip(nearby, errors):
            if second < 0 or first == second or error > MAX_DESCRIPTOR_DISTANCE_SQUARED:
                continue
            left, right = sorted((first, int(second)))
            dx, dy = locations[right] - locations[left]
            if max(abs(dx), abs(dy)) < 2 * BLOCK // STEP:
                continue
            # Recheck the pixels before counting a similar descriptor as a match.
            pixel_difference = np.abs(tiles[left] - tiles[right]).mean()
            if pixel_difference <= MAX_MEAN_PIXEL_DIFFERENCE:
                groups[int(dx), int(dy)].add(left)
    return groups


def _find_region_pairs(groups, locations, grid_shape, width, height):
    """Draw one pair of boxes per connected cluster of matching blocks."""
    ranked = []
    for (dx, dy), matches in groups.items():
        if len(matches) < MIN_BLOCKS:
            continue
        grid = np.zeros(grid_shape, np.uint8)
        x, y = locations[sorted(matches)].T
        grid[y, x] = 1
        _, _, stats, _ = cv2.connectedComponentsWithStats(grid)
        # The first row describes the background rather than a matched cluster.
        for x, y, w, h, size in stats[1:]:
            if size < MIN_BLOCKS or min(w, h) < 2:
                continue
            region_width = ((w - 1) * STEP + BLOCK) / width
            region_height = ((h - 1) * STEP + BLOCK) / height
            regions = [
                [x * STEP / width, y * STEP / height, region_width, region_height],
                [(x + dx) * STEP / width, (y + dy) * STEP / height, region_width, region_height],
            ]
            if regions_are_separate(*regions):
                ranked.append({"regions": regions, "matches": int(size)})
    ranked.sort(key=lambda pair: pair["matches"], reverse=True)
    pairs = []
    for pair in ranked:
        if len(pairs) == MAX_PAIRS:
            break
        if not any(_same_region_pair(pair, selected) for selected in pairs):
            pairs.append(pair)
    return pairs


def _same_region_pair(first, second):
    first_a, first_b = first["regions"]
    second_a, second_b = second["regions"]
    # A repeat can be reported in either order. Check both A/B assignments.
    direct = not regions_are_separate(first_a, second_a) and not regions_are_separate(first_b, second_b)
    reversed_order = not regions_are_separate(first_a, second_b) and not regions_are_separate(first_b, second_a)
    return direct or reversed_order
