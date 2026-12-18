"""Package reviewed extension files and LICENSE; no dependencies or downloads."""
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from constants import EXTENSION, EXTENSION_MANIFEST, LICENSE, PACKAGE_JSON, ROOT, XPI

manifest = json.loads(EXTENSION_MANIFEST.read_text())
assert manifest["permissions"] == ["compose", "storage"]
assert manifest["version"] == json.loads(PACKAGE_JSON.read_text())["version"]
XPI.parent.mkdir(exist_ok=True)
files = [("LICENSE", LICENSE.read_bytes())]
for file in sorted(EXTENSION.rglob("*")):
    if file.is_file():
        assert file.suffix in {".json", ".js", ".html", ".css", ".svg"}, file
        files.append((file.relative_to(EXTENSION).as_posix(), file.read_bytes()))
with ZipFile(XPI, "w", compression=ZIP_DEFLATED) as archive:
    for name, contents in files:
        entry = ZipInfo(name, (2026, 1, 1, 0, 0, 0))
        entry.compress_type = ZIP_DEFLATED
        entry.external_attr = 0o644 << 16
        archive.writestr(entry, contents)
print(XPI.relative_to(ROOT))
