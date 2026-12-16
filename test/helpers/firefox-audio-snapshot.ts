import assert from 'node:assert/strict';

interface PngImage {
  width: number;
  height: number;
  data: Buffer;
}

// Signed channel differences use actual minus reference.
function pixelDifference(expected: PngImage, actual: PngImage, offset: number) {
  const index = offset / 4;
  return {
    x: index % expected.width,
    y: Math.floor(index / expected.width),
    red: actual.data[offset] - expected.data[offset],
    green: actual.data[offset + 1] - expected.data[offset + 1],
    blue: actual.data[offset + 2] - expected.data[offset + 2],
    alpha: actual.data[offset + 3] - expected.data[offset + 3],
  };
}

// Reuse the PNG decoder exported by the pinned Playwright toolchain.
export function decodeSnapshot(bytes: Buffer): PngImage {
  const { PNG } = require('playwright-core/lib/utilsBundle') as {
    PNG: { sync: { read(bytes: Buffer): PngImage } };
  };
  return PNG.sync.read(bytes);
}

interface SnapshotRuntime {
  snapshot: string;
  project: string;
  browser: string;
  platform: string;
  version: string;
  revisionDirectory: string;
  managed: boolean;
  capturingCandidates: boolean;
}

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
