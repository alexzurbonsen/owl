import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';

const exec = promisify(execFile);

test('release_manifest verifies tags and appends published releases in order', async () => {
  const root = await mkdtemp(join(tmpdir(), 'owl-release-'));
  try {
    for (const path of [
      'scripts/release_manifest.py',
      'scripts/constants.py',
      'scripts/releases.json',
      'extension',
    ]) {
      await cp(new URL('../' + path, import.meta.url), join(root, path), { recursive: true });
    }
    const run = (...args) =>
      exec('python3', ['scripts/release_manifest.py', ...args], { cwd: root });
    const listed = async () =>
      JSON.parse(await readFile(join(root, 'scripts/releases.json'), 'utf8'));

    // The check mode verifies the tag against the extension manifest without writing.
    assert.equal(
      (await run('--check', 'v0.1.9')).stdout.trim(),
      'v0.1.9 matches extension manifest version',
    );
    await assert.rejects(run('--check', 'v9.9.9'), /does not match extension manifest version/);
    await assert.rejects(run('--check', 'v1.0'), /not an x\.y\.z release tag/);
    assert.deepEqual(await listed(), []);

    // A later release is appended; a mismatched tag is rejected first.
    await writeFile(join(root, 'extension/manifest.json'), JSON.stringify({ version: '0.2.0' }));
    await assert.rejects(run('v0.1.8'), /does not match extension manifest version/);
    assert.equal((await run('v0.2.0')).stdout.trim(), 'added 0.2.0 to releases.json');
    assert.deepEqual(await listed(), ['0.2.0']);

    // A version older than the newest listed release is rejected, e.g. a re-published old release.
    await writeFile(join(root, 'extension/manifest.json'), JSON.stringify({ version: '0.1.5' }));
    await assert.rejects(run('v0.1.5'), /must be newer than the newest listed release/);

    // Re-running for a listed release leaves the list unchanged.
    await writeFile(join(root, 'extension/manifest.json'), JSON.stringify({ version: '0.2.0' }));
    assert.equal((await run('v0.2.0')).stdout.trim(), '0.2.0 is already listed');
    assert.deepEqual(await listed(), ['0.2.0']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
