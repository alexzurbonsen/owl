"""Single place for the file names, paths, and URLs shared by the build and
release scripts.

Facts that the extension manifest itself declares (version, extension ID,
update_url) are read from extension/manifest.json, never duplicated here.
Everything else the tooling shares lives in this module.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXTENSION = ROOT / "extension"
EXTENSION_MANIFEST = EXTENSION / "manifest.json"
PACKAGE_JSON = ROOT / "package.json"
LICENSE = ROOT / "LICENSE"
XPI = ROOT / "dist" / "owl.xpi"
UPDATE_MANIFEST = ROOT / "docs" / "updates.json"
RELEASES = Path(__file__).resolve().parent / "releases.json"
TAG_PREFIX = "v"
RELEASE_DOWNLOAD_BASE = "https://github.com/alexzurbonsen/owl/releases/download"


def version_tuple(version: str) -> tuple[int, ...]:
    """Numeric key for an x.y.z version; the input regexes guarantee three parts."""
    parts = [int(part) for part in version.split(".")]
    assert len(parts) == 3, f"version must be exactly x.y.z: {version}"
    return tuple(parts)
