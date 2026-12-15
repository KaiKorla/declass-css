import assert from 'node:assert/strict';
import type { PngImage, SnapshotRuntime } from './snapshot.js';

interface Geometry {
  viewport: { width: number; height: number };
  audio: { x: number; y: number; width: number; height: number };
}

export function usesFirefoxAudioException(runtime: SnapshotRuntime) {
  return (runtime.snapshot === 'media-controls-dark.png' || runtime.snapshot === 'media-controls-light.png')
    && runtime.project === 'firefox'
    && runtime.browser === 'firefox' && runtime.platform === 'linux'
    && runtime.version === '157.0' && runtime.revisionDirectory === 'firefox-1555'
    && runtime.managed && !runtime.capturingCandidates;
}

export function assertFirefoxAudioGeometry(geometry: Geometry) {
  assert.deepEqual(geometry, {
    viewport: { width: 320, height: 900 },
    audio: { x: 16, y: 711, width: 288, height: 40 },
  }, 'Firefox audio exception requires the original viewport and audio control geometry');
}

export function compareFirefoxAudioPixels(expected: PngImage, actual: PngImage, geometry: Geometry) {
  assertFirefoxAudioGeometry(geometry);
  const { width, height } = geometry.viewport;
  const [reference, screenshot] = [expected, actual].map(image => {
    assert.equal(image.width, width, 'Firefox audio screenshot width');
    assert.equal(image.height, height, 'Firefox audio screenshot height');
    assert.equal(image.data.length, width * height * 4, 'Firefox audio screenshot RGBA length');

    // The documented bounds are inclusive. Fill the same RGBA bytes in copies only.
    const pixels = Buffer.from(image.data);
    for (let y = 729; y <= 733; y++) {
      pixels.fill(0, (y * width + 64) * 4, (y * width + 117) * 4);
    }
    return pixels;
  });

  if (screenshot.equals(reference)) return;
  for (let index = 0; index < width * height; index++) {
    if (screenshot.readUInt32BE(index * 4) !== reference.readUInt32BE(index * 4)) {
      throw new Error(`Firefox audio screenshot differs outside the excluded track at (${index % width}, ${Math.floor(index / width)})`);
    }
  }
}
