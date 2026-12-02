"""Bound and encode image previews for the desktop app."""

import base64

import cv2
import numpy as np

PREVIEW_EDGE = 1200


def preview(image):
    height, width = image.shape[:2]
    scale = min(1, PREVIEW_EDGE / max(height, width))
    if scale < 1:
        size = (max(1, round(width * scale)), max(1, round(height * scale)))
        return cv2.resize(image, size, interpolation=cv2.INTER_AREA)
    return image


def png_data(image):
    success, encoded = cv2.imencode(".png", image, [cv2.IMWRITE_PNG_COMPRESSION, 1])
    if not success:
        raise OSError("Could not create the preview.")
    return "data:image/png;base64," + base64.b64encode(encoded).decode("ascii")


def color_heatmap(values, maximum, palette):
    """Encode a heatmap using the same scale for every preview."""
    clipped = np.minimum(values, maximum)
    intensity = np.rint(clipped * (255 / maximum)).astype(np.uint8)
    return png_data(cv2.applyColorMap(intensity, palette))
