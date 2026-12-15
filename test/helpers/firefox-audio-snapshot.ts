import assert from 'node:assert/strict';
import { pixelDifference, type PngImage, type SnapshotRuntime } from './snapshot.js';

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
  for (const image of [expected, actual]) {
    assert.equal(image.width, width, 'Firefox audio screenshot width');
    assert.equal(image.height, height, 'Firefox audio screenshot height');
    assert.equal(image.data.length, width * height * 4, 'Firefox audio screenshot RGBA length');
  }

  const differences = [];
  for (let offset = 0; offset < expected.data.length; offset += 4) {
    if (expected.data.readUInt32BE(offset) === actual.data.readUInt32BE(offset)) continue;
    const difference = pixelDifference(expected, actual, offset);
    const { x, y } = difference;
    assert.ok(x >= 64 && x <= 116 && y >= 729 && y <= 733,
      `Firefox audio screenshot differs outside the excluded track at (${x}, ${y})`);
    differences.push(difference);
  }
  return differences;
}
