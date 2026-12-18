import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';

const exec = promisify(execFile);

test('update_manifest generates docs/updates.json from releases and the manifest', async () => {
  const root = await mkdtemp(join(tmpdir(), 'owl-update-'));
  try {
    for (const path of [
      'scripts/update_manifest.py',
      'scripts/constants.py',
      'scripts/releases.json',
      'extension',
    ]) {
      await cp(new URL('../' + path, import.meta.url), join(root, path), { recursive: true });
    }
    const generate = () => exec('python3', ['scripts/update_manifest.py'], { cwd: root });
    const readUpdates = async () =>
      JSON.parse(await readFile(join(root, 'docs/updates.json'), 'utf8'));

    // The generator refuses to run without an update_url in the extension manifest.
    const manifestFile = join(root, 'extension/manifest.json');
    const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
    delete manifest.browser_specific_settings.gecko.update_url;
    await writeFile(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
    await writeFile(join(root, 'scripts/releases.json'), '["0.1.9"]');
    await assert.rejects(generate, /must declare an update_url/);

    await writeFile(join(root, 'scripts/releases.json'), '["0.2.0"]');
    await writeFile(
      manifestFile,
      JSON.stringify(
        {
          ...manifest,
          browser_specific_settings: {
            gecko: {
              id: 'owl@owl.local',
              update_url: 'https://alexzurbonsen.github.io/owl/updates.json',
            },
          },
          version: '0.2.0',
        },
        null,
        2,
      ) + '\n',
    );
    assert.equal((await generate()).stdout.trim(), 'docs/updates.json (0.2.0)');
    const updates = (await readUpdates()).addons['owl@owl.local'].updates;
    assert.deepEqual(updates, [
      {
        version: '0.2.0',
        update_link: 'https://github.com/alexzurbonsen/owl/releases/download/v0.2.0/owl.xpi',
      },
    ]);

    // A version missing from releases.json is rejected.
    await writeFile(
      manifestFile,
      JSON.stringify({ ...manifest, version: '0.3.0' }, null, 2) + '\n',
    );
    await assert.rejects(
      generate,
      /add 0\.3\.0 to releases\.json before building the update manifest/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
