import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

function compare(a, b) {
  // Versions are always exactly x.y.z (enforced by the release scripts), so a
  // fixed three-way numeric compare matches Python's version_tuple.
  const parts = (value) => value.split('.').map(Number);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) {
    if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  }
  return 0;
}

test('version comparison orders numerically, not alphabetically', () => {
  assert.equal(compare('0.1.9', '0.1.10'), -1);
  assert.equal(compare('0.1.10', '0.1.9'), 1);
  assert.equal(compare('0.2.0', '0.1.19'), 1);
  assert.equal(compare('1.0.0', '1.0.0'), 0);
});

test('update path is explicit and consistent with the shipped manifest', async () => {
  const manifest = JSON.parse(await readFile(new URL('extension/manifest.json', root)));
  const gecko = manifest.browser_specific_settings.gecko;
  assert.equal(gecko.id, 'owl@owl.local');
  assert.equal(gecko.update_url, 'https://alexzurbonsen.github.io/owl/updates.json');
  const updates = JSON.parse(await readFile(new URL('docs/updates.json', root)));
  const addon = updates.addons[gecko.id];
  assert.ok(addon, 'docs/updates.json must cover the shipped extension ID');
  const versions = addon.updates.map((update) => update.version);
  assert.deepEqual(versions, [...new Set(versions)], 'no duplicate update entries');
  for (const [older, newer] of versions.slice(0, -1).map((v, i) => [v, versions[i + 1]])) {
    assert.equal(compare(older, newer), -1, 'update entries are ordered oldest first');
  }
  for (const update of addon.updates) {
    assert.match(
      update.update_link,
      /^https:\/\/github\.com\/alexzurbonsen\/owl\/releases\/download\//,
    );
  }
  if (versions.length > 0) {
    assert.ok(
      compare(manifest.version, versions.at(-1)) >= 0,
      'the manifest version must not trail the newest listed release',
    );
  }
});
