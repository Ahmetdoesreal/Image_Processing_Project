"""Show source metadata without the Studio's editing and camera labels."""

import argparse
import json
import sys
from pathlib import Path

from PIL import ExifTags, Image

from .ela import MAX_PIXELS

MAX_OUTPUT = 100_000
EXIF_ERRORS = (OSError, ValueError, TypeError, SyntaxError, KeyError, OverflowError)


def _value_text(value):
    if isinstance(value, bytes):
        preview = value[:64].hex(" ")
        return f"{preview}{' …' if len(value) > 64 else ''} ({len(value):,} bytes)"
    text = str(value)
    return text[:4096] + (" … [value shortened]" if len(text) > 4096 else "")


def read_raw_metadata(path):
    with Image.open(path) as source:
        if source.width * source.height > MAX_PIXELS:
            raise ValueError("Choose an image no larger than 24 megapixels.")
        # PNG can place text and EXIF after its image data.
        if source.format == "PNG":
            source.load()
        sections = [f"{source.format} · {source.width} × {source.height} · {source.mode}"]
        try:
            exif = source.getexif()
            if exif:
                sections.append("EXIF · main directory")
                for tag, value in exif.items():
                    sections.append(f"0x{tag:04X}  {ExifTags.TAGS.get(tag, 'Unknown tag')} = {_value_text(value)}")
                for directory in (ExifTags.IFD.Exif, ExifTags.IFD.GPSInfo, ExifTags.IFD.Interop):
                    entries = exif.get_ifd(directory)
                    if entries:
                        sections.append(f"EXIF · {directory.name} directory")
                    names = ExifTags.GPSTAGS if directory == ExifTags.IFD.GPSInfo else ExifTags.TAGS
                    for tag, value in entries.items():
                        sections.append(f"0x{tag:04X}  {names.get(tag, 'Unknown tag')} = {_value_text(value)}")
        except EXIF_ERRORS:
            sections.append("[Some EXIF entries could not be decoded.]")

        png_text = getattr(source, "text", {})
        xmp = source.info.get("xmp")
        for key, value in png_text.items():
            if key.lower() == "xml:com.adobe.xmp":
                xmp = xmp or value
            else:
                sections.append(f"PNG text · {key} = {_value_text(value)}")

        if xmp:
            sections.append("XMP packet")
            if isinstance(xmp, bytes):
                xmp = xmp.decode("utf-8", errors="replace")
            sections.append(xmp[:65536] + ("\n[XMP shortened.]" if len(xmp) > 65536 else ""))

        file_fields = {
            key: value for key, value in source.info.items()
            if key not in png_text and key not in {"exif", "xmp"}
        }
        if file_fields:
            sections.append("File properties")
            for key, value in file_fields.items():
                sections.append(f"{key} = {_value_text(value)}")
    if len(sections) == 1:
        sections.append("No embedded metadata found.")
    report = "\n".join(sections)
    return report[:MAX_OUTPUT] + ("\n[Display shortened.]" if len(report) > MAX_OUTPUT else "")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path)
    args = parser.parse_args()
    try:
        print(json.dumps(read_raw_metadata(args.image)))
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1) from error
