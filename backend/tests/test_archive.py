"""Archive handling security tests."""
import io
import stat
import zipfile
from pathlib import Path

import pytest

from app.archive import ArchiveError, safe_extract_zip
from app.config import Settings


def make_zip(tmp_path: Path, entries, name="u.zip") -> Path:
    p = tmp_path / name
    with zipfile.ZipFile(p, "w", zipfile.ZIP_DEFLATED) as z:
        for e in entries:
            if isinstance(e, zipfile.ZipInfo):
                z.writestr(e, b"target")
            else:
                n, data = e
                z.writestr(n, data)
    return p


def cfg(**kw):
    c = Settings()
    for k, v in kw.items():
        setattr(c, k, v)
    return c


def test_valid_extraction_filters_and_skips(tmp_path):
    z = make_zip(tmp_path, [("src/a.js", "x"), ("node_modules/x/index.js", "y"), (".semgrepignore", "src/"),
                            ("img.png", b"\x89PNG"), ("package.json", "{}")])
    r = safe_extract_zip(z, tmp_path / "out", cfg())
    assert sorted(r.extracted) == ["package.json", "src/a.js"]
    assert not (tmp_path / "out" / ".semgrepignore").exists(), "scanner-suppression files must be dropped"
    assert not (tmp_path / "out" / "node_modules").exists()


@pytest.mark.parametrize("bad", ["../evil.js", "/etc/evil.js", "a/../../evil.js", "C:/evil.js", "..\\evil.js"])
def test_path_traversal_rejected(tmp_path, bad):
    z = make_zip(tmp_path, [(bad, "x")])
    with pytest.raises(ArchiveError):
        safe_extract_zip(z, tmp_path / "out", cfg())
    assert not (tmp_path / "evil.js").exists()


def test_symlink_rejected(tmp_path):
    info = zipfile.ZipInfo("link.js")
    info.external_attr = (stat.S_IFLNK | 0o777) << 16
    z = make_zip(tmp_path, [info])
    with pytest.raises(ArchiveError, match="symbolic link"):
        safe_extract_zip(z, tmp_path / "out", cfg())


def test_archive_bomb_total_size(tmp_path):
    z = make_zip(tmp_path, [(f"f{i}.js", "a" * 400_000) for i in range(5)])
    with pytest.raises(ArchiveError):
        safe_extract_zip(z, tmp_path / "out", cfg(max_uncompressed_bytes=1_000_000))


def test_archive_bomb_ratio(tmp_path):
    z = make_zip(tmp_path, [("bomb.js", "0" * 5_000_000)])
    with pytest.raises(ArchiveError, match="compression ratio|size"):
        safe_extract_zip(z, tmp_path / "out", cfg(max_single_file_bytes=10_000_000))


def test_lying_header_size_is_enforced_while_streaming(tmp_path):
    z = make_zip(tmp_path, [("big.js", "a" * 300_000)])
    c = cfg(max_single_file_bytes=10_000_000, max_uncompressed_bytes=200_000)
    with pytest.raises(ArchiveError):
        safe_extract_zip(z, tmp_path / "out", c)


def test_too_many_entries(tmp_path):
    z = make_zip(tmp_path, [(f"f{i}.js", "x") for i in range(30)])
    with pytest.raises(ArchiveError, match="more than"):
        safe_extract_zip(z, tmp_path / "out", cfg(max_file_count=10))


def test_duplicate_entries(tmp_path):
    p = tmp_path / "dup.zip"
    with zipfile.ZipFile(p, "w") as z:
        z.writestr("a.js", "1")
        import warnings
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            z.writestr("A.js", "2")
    with pytest.raises(ArchiveError, match="duplicate"):
        safe_extract_zip(p, tmp_path / "out", cfg())


def test_not_a_zip(tmp_path):
    p = tmp_path / "x.zip"
    p.write_bytes(b"not a zip")
    with pytest.raises(ArchiveError, match="not a valid ZIP"):
        safe_extract_zip(p, tmp_path / "out", cfg())


def test_empty_of_supported_files(tmp_path):
    z = make_zip(tmp_path, [("a.png", b"x")])
    with pytest.raises(ArchiveError, match="no supported"):
        safe_extract_zip(z, tmp_path / "out", cfg())


def test_oversized_upload(tmp_path):
    z = make_zip(tmp_path, [("a.js", "x" * 1000)])
    with pytest.raises(ArchiveError, match="maximum allowed size"):
        safe_extract_zip(z, tmp_path / "out", cfg(max_upload_bytes=10))
