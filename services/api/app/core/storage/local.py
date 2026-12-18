"""Content-addressed local filesystem storage: key = sha256/aa/bb/<digest>."""

from __future__ import annotations

import hashlib
import os
import re
import tempfile
from pathlib import Path
from typing import BinaryIO

from app.core.storage.base import StorageError, StoredObject

_KEY_RE = re.compile(r"^sha256/[0-9a-f]{2}/[0-9a-f]{2}/[0-9a-f]{64}$")
_CHUNK = 1024 * 1024


class LocalFileStorage:
    def __init__(self, root: Path) -> None:
        self.root = root.resolve()
        self.root.mkdir(parents=True, exist_ok=True)
        (self.root / ".tmp").mkdir(exist_ok=True)

    def _path(self, key: str) -> Path:
        if not _KEY_RE.fullmatch(key):
            raise StorageError(f"invalid storage key: {key!r}")
        path = (self.root / key).resolve()
        if not path.is_relative_to(self.root):  # defence in depth; regex already blocks this
            raise StorageError("key escapes storage root")
        return path

    @staticmethod
    def key_for(digest: str) -> str:
        return f"sha256/{digest[:2]}/{digest[2:4]}/{digest}"

    def put(self, stream: BinaryIO, *, max_bytes: int | None = None) -> StoredObject:
        hasher = hashlib.sha256()
        size = 0
        fd, tmp_name = tempfile.mkstemp(dir=self.root / ".tmp")
        try:
            with os.fdopen(fd, "wb") as tmp:
                while chunk := stream.read(_CHUNK):
                    size += len(chunk)
                    if max_bytes is not None and size > max_bytes:
                        raise StorageError(f"object exceeds limit of {max_bytes} bytes")
                    hasher.update(chunk)
                    tmp.write(chunk)
                tmp.flush()
                os.fsync(tmp.fileno())
            digest = hasher.hexdigest()
            key = self.key_for(digest)
            final = self._path(key)
            final.parent.mkdir(parents=True, exist_ok=True)
            os.replace(tmp_name, final)  # atomic; identical content dedupes naturally
            return StoredObject(key=key, sha256=digest, size_bytes=size)
        finally:
            if os.path.exists(tmp_name):
                os.unlink(tmp_name)

    def open(self, key: str) -> BinaryIO:
        path = self._path(key)
        if not path.is_file():
            raise StorageError(f"object not found: {key}")
        return path.open("rb")

    def exists(self, key: str) -> bool:
        return self._path(key).is_file()

    def delete(self, key: str) -> None:
        self._path(key).unlink(missing_ok=True)

    def verify(self, key: str, expected_sha256: str) -> bool:
        hasher = hashlib.sha256()
        with self.open(key) as fh:
            while chunk := fh.read(_CHUNK):
                hasher.update(chunk)
        return hasher.hexdigest() == expected_sha256

    def healthcheck(self) -> None:
        probe = self.root / ".tmp" / ".healthcheck"
        probe.write_bytes(b"ok")
        probe.unlink()
