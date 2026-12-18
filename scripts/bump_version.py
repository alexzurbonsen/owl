"""Set the release version in package.json and the extension manifest.

Called by the release workflow with the version to release. Both files must
carry the same version (build.py asserts this), so they are updated together.
A version older than the current one is rejected; a re-run for the version
already in the manifests succeeds without changes, so the workflow is safe
to re-run after a partial failure.
"""
import json
import re
import sys

from constants import EXTENSION_MANIFEST, PACKAGE_JSON, version_tuple


def main() -> None:
    assert len(sys.argv) == 2, "usage: bump_version.py <version>"
    version = sys.argv[1].removeprefix("v")
    assert re.fullmatch(r"\d+\.\d+\.\d+", version), f"not an x.y.z version: {version}"
    manifest = json.loads(EXTENSION_MANIFEST.read_text())
    current = manifest["version"]
    if version == current:
        print(f"{version} is already the manifest version")
        return
    assert version_tuple(version) > version_tuple(current), (
        f"{version} must be newer than the current version {current}"
    )
    for path in (PACKAGE_JSON, EXTENSION_MANIFEST):
        source = path.read_text()
        replaced, count = re.subn(
            rf'"version": "{re.escape(current)}"', f'"version": "{version}"', source
        )
        assert count == 1, f"expected exactly one version field in {path.name}"
        path.write_text(replaced)
    print(f"bumped {current} -> {version}")


if __name__ == "__main__":
    main()
