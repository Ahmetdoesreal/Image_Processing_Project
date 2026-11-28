"""Find geometrically consistent repeated regions within one image."""

import cv2
import numpy as np

MAX_EDGE = 1400
MAX_FEATURES = 1800
MIN_MATCHES = 7
MAX_PAIRS = 4
MIN_FEATURE_GAP = 28
MATCH_RATIO = 0.8
MAX_DESCRIPTOR_DISTANCE = 240
MAX_REGION_OVERLAP = 0.2


def _region(points, width, height):
    x, y, w, h = cv2.boundingRect(points)
    left, top = max(0, x - 5), max(0, y - 5)
    right, bottom = min(width, x + w + 5), min(height, y + h + 5)
    return [left / width, top / height, (right - left) / width, (bottom - top) / height]


def regions_are_separate(first, second):
    """Allow a little overlap between two boxes in normalized image coordinates."""
    x1, y1, width1, height1 = first
    x2, y2, width2, height2 = second
    overlap_width = max(0, min(x1 + width1, x2 + width2) - max(x1, x2))
    overlap_height = max(0, min(y1 + height1, y2 + height2) - max(y1, y2))
    smaller_area = min(width1 * height1, width2 * height2)
    return overlap_width * overlap_height < MAX_REGION_OVERLAP * smaller_area


def _match_features(points, descriptors):
    # Build a mask of permitted matches so a keypoint cannot match itself or its neighbors.
    squared_distances = ((points[:, None] - points[None, :]) ** 2).sum(axis=2)
    mask = (squared_distances >= MIN_FEATURE_GAP ** 2).astype(np.uint8)
    matcher = cv2.BFMatcher(cv2.NORM_L2)
    nearest = matcher.knnMatch(descriptors, descriptors, k=2, mask=mask)

    choices = {}
    for candidates in nearest:
        if len(candidates) != 2:
            continue
        best, runner_up = candidates
        # Keep a match only if it is close and clearly better than the second choice.
        if best.distance < MATCH_RATIO * runner_up.distance and best.distance < MAX_DESCRIPTOR_DISTANCE:
            choices[best.queryIdx] = best.trainIdx

    matches = []
    for first, second in choices.items():
        if first >= second or choices.get(second) != first:
            continue
        # Orient each pair consistently before fitting a geometric transform.
        delta = points[second] - points[first]
        main_axis = np.argmax(np.abs(delta))
        if delta[main_axis] < 0:
            first, second = second, first
        matches.append((first, second))
    return matches


def detect_duplicates(image):
    """Return candidate pairs with normalized bounding boxes and inlier counts."""
    height, width = image.shape[:2]
    scale = min(1, MAX_EDGE / max(height, width))
    if min(height, width) * scale < 32:
        return []
    if scale < 1:
        image = cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)

    height, width = image.shape[:2]
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    keypoints, descriptors = cv2.SIFT_create(nfeatures=MAX_FEATURES).detectAndCompute(gray, None)
    if descriptors is None or len(descriptors) < 2 * MIN_MATCHES:
        return []

    points = np.array([point.pt for point in keypoints], dtype=np.float32)
    matches = _match_features(points, descriptors)
    if len(matches) < MIN_MATCHES:
        return []

    indices = np.array(matches)
    source, target = points[indices[:, 0]], points[indices[:, 1]]
    pairs = []
    # Fit the strongest group of matches, remove it, and look for another copy.
    for _ in range(MAX_PAIRS * 2):
        if len(source) < MIN_MATCHES or len(pairs) == MAX_PAIRS:
            break
        _, inliers = cv2.estimateAffinePartial2D(
            source, target, method=cv2.RANSAC, ransacReprojThreshold=3.5, maxIters=1000,
        )
        if inliers is None or inliers.sum() < MIN_MATCHES:
            break
        keep = inliers.ravel().astype(bool)
        first, second = source[keep], target[keep]
        source, target = source[~keep], target[~keep]
        # Several descriptor orientations can belong to one keypoint location.
        occupied_first = np.unique(np.floor(first / 5), axis=0)
        occupied_second = np.unique(np.floor(second / 5), axis=0)
        if min(len(occupied_first), len(occupied_second)) < MIN_MATCHES:
            continue

        region_a, region_b = _region(first, width, height), _region(second, width, height)
        if regions_are_separate(region_a, region_b):
            pairs.append({"regions": [region_a, region_b], "matches": len(first)})
    return pairs
