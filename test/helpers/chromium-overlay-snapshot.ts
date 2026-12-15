import assert from 'node:assert/strict';
import type { PngImage, SnapshotRuntime } from './snapshot.js';

export function usesChromiumOverlayException(runtime: SnapshotRuntime) {
  return (runtime.snapshot === 'dialog-dark.png' || runtime.snapshot === 'popover-dark.png')
    && runtime.project === 'chromium' && runtime.browser === 'chromium' && runtime.platform === 'linux'
    && runtime.version === '156.0.8078.4'
    && ['chromium-1248', 'chromium_headless_shell-1248'].includes(runtime.revisionDirectory)
    && runtime.managed && !runtime.capturingCandidates;
}

export function compareChromiumOverlayPixels(expected: PngImage, actual: PngImage) {
  for (const image of [expected, actual]) {
    assert.equal(image.width, 320, 'Chromium overlay screenshot width');
    assert.equal(image.height, 900, 'Chromium overlay screenshot height');
    assert.equal(image.data.length, 320 * 900 * 4, 'Chromium overlay screenshot RGBA length');
  }

  let changed = 0;
  for (let i = 0; i < expected.data.length; i += 4) {
    if (expected.data.readUInt32BE(i) === actual.data.readUInt32BE(i)) continue;
    const at = `(${i / 4 % expected.width}, ${Math.floor(i / 4 / expected.width)})`;
    assert.equal(actual.data[i + 3], expected.data[i + 3], `Alpha changed at ${at}`);
    for (let channel = 0; channel < 3; channel++) {
      const delta = Math.abs(actual.data[i + channel] - expected.data[i + channel]);
      assert.ok(delta <= 1, `RGB channel delta ${delta} exceeds one at ${at}`);
    }
    changed++;
    assert.ok(changed <= 2, `Third changed pixel at ${at}`);
  }
  return changed;
}
