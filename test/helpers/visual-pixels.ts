import assert from 'node:assert/strict';
import { pixelDifference, type PngImage, type SnapshotRuntime } from './snapshot.js';

export function usesManagedLinuxVisualPolicy(runtime: SnapshotRuntime) {
  return runtime.platform === 'linux' && runtime.managed && !runtime.capturingCandidates
    && runtime.project === runtime.browser && ['chromium', 'firefox', 'webkit'].includes(runtime.browser);
}

export function compareManagedLinuxPixels(expected: PngImage, actual: PngImage) {
  assert.equal(actual.width, expected.width, 'Screenshot width differs from reference');
  assert.equal(actual.height, expected.height, 'Screenshot height differs from reference');
  for (const image of [expected, actual]) {
    assert.equal(image.data.length, image.width * image.height * 4, 'Invalid screenshot RGBA length');
  }

  const differences = [];
  for (let offset = 0; offset < expected.data.length; offset += 4) {
    if (expected.data.readUInt32BE(offset) === actual.data.readUInt32BE(offset)) continue;
    const difference = pixelDifference(expected, actual, offset);
    const { x, y, red, green, blue, alpha } = difference;
    const at = `(${x}, ${y})`;
    assert.equal(alpha, 0, `Alpha changed at ${at}`);
    const delta = Math.max(Math.abs(red), Math.abs(green), Math.abs(blue));
    assert.ok(delta <= 1, `RGB channel delta ${delta} exceeds one at ${at}`);
    assert.ok(differences.length < 5, `Sixth changed pixel at ${at}`);
    differences.push(difference);
  }
  return differences;
}
