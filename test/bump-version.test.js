import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';

const exec = promisify(execFile);

test('bump_version sets the release version in both manifests', async () => {
  const root = await mkdtemp(join(tmpdir(), 'owl-bump-'));
  try {
    for (const path of [
      'scripts/bump_version.py',
      'scripts/constants.py',
      'extension',
      'package.json',
    ]) {
      await cp(new URL('../' + path, import.meta.url), join(root, path), { recursive: true });
    }
    const run = (...args) => exec('python3', ['scripts/bump_version.py', ...args], { cwd: root });
    const version = async () =>
      JSON.parse(await readFile(join(root, 'extension/manifest.json'), 'utf8')).version;

    // Non-versions and downgrades are rejected before any file changes; the
    // current version is a no-op instead.
    await assert.rejects(run('latest'), /not an x\.y\.z version/);
    await assert.rejects(run('0.1.8'), /must be newer than the current version/);
    assert.equal(await version(), '0.1.9');
    assert.equal((await run('v0.1.9')).stdout.trim(), '0.1.9 is already the manifest version');

    // A valid bump updates both files.
    assert.equal((await run('v0.2.0')).stdout.trim(), 'bumped 0.1.9 -> 0.2.0');
    assert.equal(await version(), '0.2.0');
    assert.equal(JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).version, '0.2.0');

    // Re-running for the current version succeeds without changes, so the
    // release workflow is safe to re-run after a partial failure.
    assert.equal((await run('v0.2.0')).stdout.trim(), '0.2.0 is already the manifest version');
    assert.equal(await version(), '0.2.0');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
