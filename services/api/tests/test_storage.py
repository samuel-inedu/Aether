from __future__ import annotations

import io

import pytest

from app.core.storage import AssetStorage, LocalFileStorage, StorageError


def test_satisfies_protocol(storage: LocalFileStorage) -> None:
    assert isinstance(storage, AssetStorage)


def test_put_open_roundtrip_and_dedupe(storage: LocalFileStorage) -> None:
    a = storage.put(io.BytesIO(b"hello aether"))
    b = storage.put(io.BytesIO(b"hello aether"))
    assert a == b
    assert a.size_bytes == 12
    assert a.key.startswith(f"sha256/{a.sha256[:2]}/{a.sha256[2:4]}/")
    with storage.open(a.key) as fh:
        assert fh.read() == b"hello aether"
    assert storage.verify(a.key, a.sha256)
    assert not storage.verify(a.key, "0" * 64)


def test_size_limit_leaves_no_temp_files(storage: LocalFileStorage) -> None:
    with pytest.raises(StorageError):
        storage.put(io.BytesIO(b"x" * 11), max_bytes=10)
    assert list((storage.root / ".tmp").iterdir()) == []


@pytest.mark.parametrize("key", ["../etc/passwd", "sha256/../../x", "/abs", "sha256/aa/bb/zz"])
def test_rejects_invalid_keys(storage: LocalFileStorage, key: str) -> None:
    with pytest.raises(StorageError):
        storage.open(key)


def test_delete_and_exists(storage: LocalFileStorage) -> None:
    obj = storage.put(io.BytesIO(b"bye"))
    assert storage.exists(obj.key)
    storage.delete(obj.key)
    assert not storage.exists(obj.key)
    with pytest.raises(StorageError):
        storage.open(obj.key)


def test_healthcheck(storage: LocalFileStorage) -> None:
    storage.healthcheck()
