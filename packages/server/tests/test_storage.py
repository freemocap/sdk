import json
from pathlib import Path

import pytest

from freemocap_sdk.storage import atomic_json, file_digest, inventory, project_lock, publish_directory, resolve_relative
from freemocap_sdk import storage


def test_atomic_json_invalid_value_preserves_previous(tmp_path):
    path = tmp_path / "sample_project.json"
    atomic_json(path, {"value": 1})
    with pytest.raises(ValueError):
        atomic_json(path, {"value": float("nan")})
    assert json.loads(path.read_text()) == {"value": 1}
    assert list(tmp_path.glob(".pending-*")) == []


@pytest.mark.parametrize("relative", ["../outside", "/absolute", "a/../b", "a\\b", "C:/outside", "a//b", ""])
def test_relative_escape_rejected(tmp_path, relative):
    with pytest.raises(ValueError):
        resolve_relative(tmp_path, relative)


def test_read_only_resolution_and_inventory(tmp_path):
    missing = tmp_path / "missing"
    assert resolve_relative(missing, "nested/file") == missing / "nested/file"
    with pytest.raises(NotADirectoryError):
        inventory(missing)
    assert not missing.exists()
    path = tmp_path / "data"
    path.write_bytes(b"abc")
    assert inventory(tmp_path)["data"].sha256 == file_digest(path)
    assert inventory(tmp_path)["data"].bytes == 3


def test_revision_publication_never_overwrites(tmp_path):
    staging = tmp_path / "staging"
    staging.mkdir()
    atomic_json(staging / "result_manifest.json", {"complete": True})
    destination = tmp_path / "revision"
    with project_lock(tmp_path):
        publish_directory(staging=staging, destination=destination)
    assert (destination / "result_manifest.json").is_file()
    staging.mkdir()
    with pytest.raises(FileExistsError):
        publish_directory(staging=staging, destination=destination)
    assert staging.exists()

@pytest.mark.parametrize('winerror', [5, 32, 33])
def test_publication_retries_transient_windows_lock(tmp_path, monkeypatch, winerror):
    staging, destination = tmp_path/'staging', tmp_path/'revision'
    staging.mkdir(); (staging/'manifest.json').write_text('{}')
    rename = Path.rename
    calls = []
    def locked_once(path, target):
        calls.append(path)
        if len(calls) == 1:
            error = PermissionError('temporary Windows lock'); error.winerror = winerror
            raise error
        return rename(path, target)
    monkeypatch.setattr(Path, 'rename', locked_once)
    monkeypatch.setattr(storage.time, 'sleep', lambda delay: None)
    publish_directory(staging=staging, destination=destination)
    assert len(calls) == 2
    assert (destination/'manifest.json').read_text() == '{}'
    assert not staging.exists()


def test_publication_retry_exhaustion_preserves_staging_and_original_error(tmp_path, monkeypatch):
    staging, destination = tmp_path/'staging', tmp_path/'revision'
    staging.mkdir(); (staging/'manifest.json').write_text('validated')
    failure = PermissionError('persistent access denial'); failure.winerror = 5
    calls, waits = [], []
    def deny(path, target):
        calls.append((path, target)); raise failure
    monkeypatch.setattr(Path, 'rename', deny)
    monkeypatch.setattr(storage.time, 'sleep', waits.append)
    with pytest.raises(PermissionError) as raised:
        publish_directory(staging=staging, destination=destination)
    assert raised.value is failure
    assert len(calls) == 6 and sum(waits) == pytest.approx(1.55)
    assert (staging/'manifest.json').read_text() == 'validated'
    assert not destination.exists()


@pytest.mark.parametrize('winerror', [None, 2, 17, 112, 183])
def test_publication_does_not_retry_unrelated_errors(tmp_path, monkeypatch, winerror):
    staging = tmp_path/'staging'; staging.mkdir()
    failure = OSError('unrelated publication error')
    if winerror is not None: failure.winerror = winerror
    calls, waits = [], []
    def fail(path, target): calls.append(path); raise failure
    monkeypatch.setattr(Path, 'rename', fail)
    monkeypatch.setattr(storage.time, 'sleep', waits.append)
    with pytest.raises(OSError) as raised:
        publish_directory(staging=staging, destination=tmp_path/'revision')
    assert raised.value is failure and len(calls) == 1 and not waits
    assert staging.is_dir()


def test_publication_destination_created_during_retry_is_never_overwritten(tmp_path, monkeypatch):
    staging, destination = tmp_path/'staging', tmp_path/'revision'
    staging.mkdir(); (staging/'manifest.json').write_text('new revision')
    calls = []
    def locked(path, target):
        calls.append(path)
        failure = PermissionError('temporary lock'); failure.winerror = 32; raise failure
    def competing_publication(delay):
        destination.mkdir(); (destination/'manifest.json').write_text('existing revision')
    monkeypatch.setattr(Path, 'rename', locked)
    monkeypatch.setattr(storage.time, 'sleep', competing_publication)
    with pytest.raises(FileExistsError): publish_directory(staging=staging, destination=destination)
    assert len(calls) == 1
    assert (destination/'manifest.json').read_text() == 'existing revision'
    assert (staging/'manifest.json').read_text() == 'new revision'
