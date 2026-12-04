"""Measure and compare image boxes stored as x, y, width, height."""


def intersection_area(first, second):
    x1, y1, width1, height1 = first
    x2, y2, width2, height2 = second
    width = max(0, min(x1 + width1, x2 + width2) - max(x1, x2))
    height = max(0, min(y1 + height1, y2 + height2) - max(y1, y2))
    return width * height


def intersection_over_union(first, second):
    shared = intersection_area(first, second)
    return shared / (first[2] * first[3] + second[2] * second[3] - shared)


def same_region_pair(first, second):
    """Accept 20% intersection-over-union for both boxes, in either order."""
    a, b = first
    c, d = second
    return (
        intersection_over_union(a, c) >= 0.2 and intersection_over_union(b, d) >= 0.2
        or intersection_over_union(a, d) >= 0.2 and intersection_over_union(b, c) >= 0.2
    )


def example_pair(pairs, source, edit):
    """Find a reported pair that overlaps both documented areas in either order."""
    best = None
    best_overlap = 0.25
    for pair in pairs:
        first, second = pair["regions"]
        for donor, copy in ((first, second), (second, first)):
            overlap = min(intersection_over_union(source, donor), intersection_over_union(edit, copy))
            if overlap > best_overlap:
                best = {"regions": [donor, copy], "matches": pair["matches"], "overlap": overlap}
                best_overlap = overlap
    return best
