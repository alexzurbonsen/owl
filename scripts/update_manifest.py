"""Write docs/updates.json, the Thunderbird update manifest for the built XPI.

The update manifest is derived from the extension manifest (version,
extension ID, update_url) and scripts/releases.json, which lists the versions
known to be published as GitHub releases. Each entry points at that release's
XPI. Thunderbird asks the published update manifest for updates; entries for
versions newer than an installation trigger them.
"""
import json

from constants import (
    EXTENSION_MANIFEST,
    RELEASE_DOWNLOAD_BASE,
    RELEASES,
    ROOT,
    TAG_PREFIX,
    UPDATE_MANIFEST,
    XPI,
)


def main() -> None:
    manifest = json.loads(EXTENSION_MANIFEST.read_text())
    version = manifest["version"]
    listed = json.loads(RELEASES.read_text())
    assert version in listed, f"add {version} to releases.json before building the update manifest"
    gecko = manifest["browser_specific_settings"]["gecko"]
    update_url = gecko.get("update_url")
    assert update_url, "the extension manifest must declare an update_url"
    updates = [
        {
            "version": release,
            "update_link": f"{RELEASE_DOWNLOAD_BASE}/{TAG_PREFIX}{release}/{XPI.name}",
        }
        for release in listed
    ]
    document = {"addons": {gecko["id"]: {"updates": updates}}}
    UPDATE_MANIFEST.parent.mkdir(exist_ok=True)
    UPDATE_MANIFEST.write_text(json.dumps(document, indent=2) + "\n")
    print(f"{UPDATE_MANIFEST.relative_to(ROOT)} ({version})")


if __name__ == "__main__":
    main()
