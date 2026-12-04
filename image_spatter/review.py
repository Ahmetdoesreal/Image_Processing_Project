"""Turn measured image traces into regions and file notes for human review."""

import cv2
import numpy as np

from .previews import preview
from .regions import intersection_area, same_region_pair

MIN_PRIORITY_FEATURES = 12
MIN_BOX_COVERAGE = 0.6
MAX_SHIFT_GAP = 0.015


def _box_coverage(first, second):
    smaller = min(first[2] * first[3], second[2] * second[3])
    return intersection_area(first, second) / smaller


def _box_shift(first, second):
    return [(second[i] + second[i + 2] / 2) - (first[i] + first[i + 2] / 2)
            for i in (0, 1)]


def _aligned_block_pair(features, blocks):
    if same_region_pair(features, blocks):
        return max((blocks, blocks[::-1]), key=lambda candidate: sum(
            intersection_area(a, b) for a, b in zip(features, candidate)
        ))

    # Blocks may find a small strip inside each broader feature box.
    # Check both endpoints and the displacement before treating them as one repeat.
    first, second = features
    feature_shift = _box_shift(first, second)
    for start, end in (blocks, blocks[::-1]):
        if min(_box_coverage(first, start), _box_coverage(second, end)) < MIN_BOX_COVERAGE:
            continue
        block_shift = _box_shift(start, end)
        if all(abs(a - b) <= MAX_SHIFT_GAP for a, b in zip(feature_shift, block_shift)):
            return [start, end]
    return None


def _repeat_findings(features, blocks):
    priority = []
    weaker = []
    used_blocks = set()
    for pair in features:
        regions = pair['regions']
        block_regions = None
        for i, block in enumerate(blocks):
            aligned = _aligned_block_pair(regions, block['regions'])
            if aligned:
                used_blocks.add(i)
                block_regions = block_regions or aligned
        finding = {'kind': 'repeat', 'tool': 'features', 'regions': regions,
                   'agreement': block_regions is not None}
        if block_regions:
            finding['blockRegions'] = block_regions
        if block_regions or pair['matches'] >= MIN_PRIORITY_FEATURES:
            priority.append(finding)
        else:
            weaker.append(finding)
    for i, pair in enumerate(blocks):
        if i not in used_blocks:
            weaker.append({'kind': 'repeat', 'tool': 'blocks', 'regions': pair['regions'],
                           'agreement': False})
    priority.sort(key=lambda finding: finding['agreement'], reverse=True)
    return priority, weaker


def _noise_regions(image, residual):
    """Look for groups of unusually grainy or smooth tiles among similar neighbors."""
    gray = cv2.cvtColor(preview(image), cv2.COLOR_BGR2GRAY)
    residual = preview(residual)
    height, width = gray.shape
    # Keep tiles large enough to compare and limit the count on wide images.
    tile = max(24, round(min(height, width) / 14), round(max(height, width) / 40))
    rows, columns = height // tile, width // tile
    if min(rows, columns) < 5:
        return []
    smoothed = cv2.GaussianBlur(gray.astype(np.float32), (0, 0), 2)
    dx = cv2.Sobel(smoothed, -1, 1, 0, scale=0.125)
    dy = cv2.Sobel(smoothed, -1, 0, 1, scale=0.125)
    gradient = cv2.magnitude(dx, dy)
    brightness = np.zeros((rows, columns))
    strength = np.full((rows, columns), np.nan)
    for row, column in np.ndindex(rows, columns):
        area = np.s_[row * tile:(row + 1) * tile, column * tile:(column + 1) * tile]
        # Busy textures and hard boundaries are poor places to compare grain.
        if np.percentile(gradient[area], 85) > 2.5:
            continue
        brightness[row, column] = np.median(gray[area])
        strength[row, column] = np.median(residual[area])

    outliers = np.zeros((rows, columns), np.int8)
    for row, column in np.argwhere(np.isfinite(strength)):
        area = np.s_[max(0, row - 3):row + 4, max(0, column - 3):column + 4]
        comparable = np.isfinite(strength[area]) & (abs(brightness[area] - brightness[row, column]) <= 15)
        comparable[min(row, 3), min(column, 3)] = False
        neighbors = strength[area][comparable]
        if neighbors.size < 6:
            continue
        baseline = np.median(neighbors)
        # Skip neighborhoods with no common grain level to use as a comparison.
        if np.mean(abs(neighbors - baseline) <= max(0.8, baseline * 0.45)) < 0.6:
            continue
        value = strength[row, column]
        if value >= max(baseline + 1.5, baseline * 1.85):
            outliers[row, column] = 1
        elif baseline >= max(value + 1.5, value * 1.85):
            outliers[row, column] = -1

    regions = []
    for sign, direction in ((1, 'more'), (-1, 'less')):
        _, _, stats, _ = cv2.connectedComponentsWithStats((outliers == sign).astype(np.uint8), connectivity=4)
        for x, y, w, h, count in stats[1:]:
            if count < 2 or w * h > rows * columns / 4:
                continue
            box = [x * tile / width, y * tile / height, w * tile / width, h * tile / height]
            regions.append((count, {'kind': 'grain', 'tool': 'noise', 'regions': [box], 'direction': direction}))
    regions.sort(key=lambda item: item[0], reverse=True)
    return [finding for _, finding in regions[:2]]


def review_signals(image, features, blocks, metadata, residual):
    """List pixel findings and file notes without assigning an authenticity score."""
    priority, weaker = _repeat_findings(features, blocks)
    fields = metadata['fields']
    history = [field for field in fields if field['flag'] in {'Edit history', 'Derived asset'}]
    editors = [field for field in fields if field['flag'] == 'Known editor']
    notes = []
    if history:
        notes.append({'kind': 'history', 'tool': 'metadata', 'field': history[0]})
    if editors:
        notes.append({'kind': 'editor', 'tool': 'metadata', 'field': editors[0]})
    return {'findings': priority + _noise_regions(image, residual), 'weakerMatches': weaker, 'notes': notes}
