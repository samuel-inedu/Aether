"""Asset storage contract. Callers depend on this Protocol only, never on a backend, so
local disk can later be swapped for S3-compatible storage (MinIO etc.) without code changes."""

from __future__ import annotations

from dataclasses import dataclass
from typing import BinaryIO, Protocol, runtime_checkable


class StorageError(Exception):
    """Raised for invalid keys, missing objects or integrity failures."""


@dataclass(frozen=True)
class StoredObject:
    key: str
    sha256: str
    size_bytes: int


@runtime_checkable
class AssetStorage(Protocol):
    def put(self, stream: BinaryIO, *, max_bytes: int | None = None) -> StoredObject: ...

    def open(self, key: str) -> BinaryIO: ...

    def exists(self, key: str) -> bool: ...

    def delete(self, key: str) -> None: ...

    def verify(self, key: str, expected_sha256: str) -> bool: ...

    def healthcheck(self) -> None: ...
