"""Install the 100 selected CG-1050 originals and edits from Mendeley Data."""

import io
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile

DATA = Path(__file__).resolve().parents[1] / "data" / "forensic-samples"
ARCHIVES = {
    "original": ("b34b7785-3591-4aea-a539-fdea01e2d6fe", 188764303),
    "edited": ("00dbe789-25f9-4cb1-bf83-f033971ce185", 1577409281),
}


class RemoteZip(io.RawIOBase):
    """Read only the requested ZIP ranges from the publisher's server."""

    def __init__(self, url, size, directory=b""):
        self.url = url
        self.size = size
        self.offset = 0
        self.start = size - len(directory)
        self.buffer = directory

    def seek(self, offset, whence=0):
        self.offset = (0, self.offset, self.size)[whence] + offset
        return self.offset

    def tell(self):
        return self.offset

    def seekable(self):
        return True

    def fetch(self, start, end):
        self.buffer = subprocess.check_output([
            "curl", "--fail", "--silent", "--show-error", "--location",
            "--retry", "2", "--max-time", "45", "--max-filesize", str(end - start),
            "--range", f"{start}-{end - 1}", self.url,
        ])
        if len(self.buffer) != end - start:
            raise OSError("The archive server returned a different byte range.")
        self.start = start

    def read(self, size=-1):
        end = self.size if size < 0 else min(self.size, self.offset + size)
        if end <= self.offset:
            return b""
        if not (self.start <= self.offset and end <= self.start + len(self.buffer)):
            self.fetch(self.offset, end)
        data = self.buffer[self.offset - self.start:end - self.start]
        self.offset = end
        return data


def install_members(kind, members, root):
    file_id, size = ARCHIVES[kind]
    url = f"https://data.mendeley.com/public-files/datasets/dk84bmnyw9/files/{file_id}/file_downloaded"
    folder = root / "library" / kind
    folder.mkdir(parents=True, exist_ok=True)
    missing = [member for member in members if not (folder / Path(member).name).is_file()]
    if not missing:
        return
    archive = RemoteZip(url, size)
    archive.fetch(size - 524288, size)
    directory = archive.buffer

    def install(member):
        reader = RemoteZip(url, size, directory)
        with ZipFile(reader) as zipped:
            info = zipped.getinfo(member)
            # Allow for both variable-length fields in a ZIP local header.
            end = min(size, info.header_offset + 30 + 2 * 65535 + info.compress_size)
            reader.fetch(info.header_offset, end)
            payload = zipped.read(info)  # zipfile verifies the entry CRC.
        # The final file only appears once its complete contents are available.
        destination = folder / Path(member).name
        with NamedTemporaryFile(dir=folder, delete=False) as output:
            temporary = Path(output.name)
            try:
                output.write(payload)
                output.close()
                temporary.replace(destination)
            finally:
                temporary.unlink(missing_ok=True)

    print(f"Downloading {len(missing)} {kind} images…", flush=True)
    with ThreadPoolExecutor(max_workers=8) as pool:
        for count, _ in enumerate(pool.map(install, missing), start=1):
            if count % 10 == 0 or count == len(missing):
                print(f"{kind}: {count}/{len(missing)}", flush=True)


def main():
    catalog = json.loads((DATA / "library.json").read_text(encoding="utf-8"))
    for kind in ARCHIVES:
        install_members(kind, [sample[kind] for sample in catalog], DATA)
    print(f"{len(catalog)} paired samples available in {DATA / 'library'}.")


if __name__ == "__main__":
    main()
