import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { shell, shellPath } from '../helpers/shell.js';

for (const outcome of ['verified', 'download failure', 'checksum mismatch', 'version mismatch']) {
  test(`pinned Zola provisioning: ${outcome}`, async ({}, testInfo) => {
    const root = testInfo.outputPath();
    const fixtures = join(root, 'fixtures');
    const bin = join(root, 'bin');
    await mkdir(fixtures, { recursive: true });
    await mkdir(bin);
    const installer = await readFile('.github/actions/setup-zola/install.sh', 'utf8');
    const version = /^version=(\d+\.\d+\.\d+)$/m.exec(installer)?.[1];
    expect(version).toBeTruthy();
    expect(installer).toMatch(/^sha256=[0-9a-f]{64}$/m);

    await writeFile(join(fixtures, 'zola'),
      `#!/bin/sh\nprintf '%s\\n' 'zola ${outcome === 'version mismatch' ? '0.0.0' : version}'\n`, { mode: 0o755 });
    const archive = join(root, 'fixture.tar.gz');
    // GNU tar treats the colon in a Windows drive path as a remote archive.
    const pack = spawnSync(shell, ['-c', 'tar -czf fixture.tar.gz -C fixtures zola'], { cwd: root, encoding: 'utf8' });
    expect(pack.status, pack.stderr).toBe(0);
    const sha = createHash('sha256').update(await readFile(archive)).digest('hex');
    const script = join(root, 'install.sh');
    await writeFile(script, installer.replace(/^sha256=[0-9a-f]{64}$/m,
      `sha256=${outcome === 'checksum mismatch' ? '0'.repeat(64) : sha}`));

    await writeFile(join(bin, 'curl'), `#!/bin/sh
set -eu
test "$1" = --disable
while [ "$1" != --output ]; do shift; done
test "$3" = "https://github.com/getzola/zola/releases/download/v${version}/zola-v${version}-x86_64-unknown-linux-gnu.tar.gz"
${outcome === 'download failure' ? 'exit 22' : 'cp "$FIXTURE_ARCHIVE" "$2"'}
`, { mode: 0o755 });
    const githubPath = join(root, 'github-path');
    await writeFile(githubPath, '');
    const result = spawnSync(shell, ['-c', 'fixture_bin=$(cd "$1" && pwd) && PATH="$fixture_bin:$PATH" sh "$2"',
      'run', shellPath(bin), shellPath(script)], {
      encoding: 'utf8',
      env: {
        ...process.env, RUNNER_OS: 'Linux', RUNNER_ARCH: 'X64', RUNNER_TEMP: shellPath(root),
        FIXTURE_ARCHIVE: shellPath(archive), GITHUB_PATH: shellPath(githubPath),
      },
    });
    const published = await readFile(githubPath, 'utf8');
    if (outcome === 'verified') {
      expect(result.status, result.stderr).toBe(0);
      expect(published).toMatch(/declass-zola\.[^\n]+\n$/);
    } else {
      expect(result.status, result.stderr).toBe(outcome === 'download failure' ? 22 : 1);
      expect(published).toBe('');
      if (outcome === 'checksum mismatch') expect(result.stderr).toContain('SHA-256 mismatch');
      if (outcome === 'download failure' || outcome === 'checksum mismatch') {
        const install = (await readdir(root)).find(name => name.startsWith('declass-zola.'));
        expect(install).toBeDefined();
        expect(await readdir(join(root, install!))).not.toContain('zola');
      }
      if (outcome === 'version mismatch') expect(result.stderr).toContain('got zola 0.0.0');
    }
  });
}
