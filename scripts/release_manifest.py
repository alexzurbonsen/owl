"""List a published release in scripts/releases.json.

Called by the release workflow. The release workflow first runs --check to
verify the tag against the extension manifest before building anything, then
runs the plain form after the GitHub release exists, so the generated update
manifest can only point at XPIs that are actually downloadable. Re-running
for an already listed version succeeds without changes.
"""
import json
import re
import sys

from constants import EXTENSION_MANIFEST, RELEASES, TAG_PREFIX, version_tuple


def check(tag: str) -> None:
    assert re.fullmatch(rf"{TAG_PREFIX}\d+\.\d+\.\d+", tag), f"not an x.y.z release tag: {tag}"
    version = tag[len(TAG_PREFIX) :]
    manifest = json.loads(EXTENSION_MANIFEST.read_text())
    assert manifest["version"] == version, (
        f"release {tag} does not match extension manifest version {manifest['version']}"
    )


def main() -> None:
    argv = sys.argv[1:]
    check_only = "--check" in argv
    if check_only:
        argv.remove("--check")
    assert len(argv) == 1, "usage: release_manifest.py [--check] v<version>"
    tag = argv[0]
    check(tag)
    if check_only:
        print(f"{tag} matches extension manifest version")
        return
    version = tag[len(TAG_PREFIX) :]
    listed = json.loads(RELEASES.read_text())
    parsed = [version_tuple(item) for item in listed]
    if version_tuple(version) in parsed:
        print(f"{version} is already listed")
        return
    assert not parsed or parsed[-1] < version_tuple(version), (
        f"{tag} must be newer than the newest listed release {listed[-1]}"
    )
    listed.append(version)
    RELEASES.write_text(json.dumps(listed, indent=2) + "\n")
    print(f"added {version} to releases.json")


if __name__ == "__main__":
    main()
