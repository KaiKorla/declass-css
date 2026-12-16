import { test } from '@playwright/test';
import assert from 'node:assert/strict';
import { compareManagedLinuxPixels, usesManagedLinuxVisualPolicy } from '../helpers/visual-pixels.js';

function image(width = 3, height = 2) {
  return { width, height, data: Buffer.alloc(width * height * 4, 128) };
}

test('zero differences match exactly', () => {
  assert.deepEqual(compareManagedLinuxPixels(image(), image()), []);
});

test('five changed pixels pass and report each coordinate and signed channel delta once', () => {
  const expected = image();
  const actual = image();
  actual.data.set([127, 129, 128], 0);
  actual.data[5] = 127;
  actual.data[10] = 129;
  actual.data[12] = 129;
  actual.data[22] = 127;
  const before = Buffer.from(actual.data);
  assert.deepEqual(compareManagedLinuxPixels(expected, actual), [
    { x: 0, y: 0, red: -1, green: 1, blue: 0, alpha: 0 },
    { x: 1, y: 0, red: 0, green: -1, blue: 0, alpha: 0 },
    { x: 2, y: 0, red: 0, green: 0, blue: 1, alpha: 0 },
    { x: 0, y: 1, red: 1, green: 0, blue: 0, alpha: 0 },
    { x: 2, y: 1, red: 0, green: 0, blue: -1, alpha: 0 },
  ]);
  assert.ok(actual.data.equals(before));
  assert.ok(expected.data.equals(image().data));
});

test('a sixth differing pixel fails even when every RGB delta is one', () => {
  const actual = image();
  for (let offset = 0; offset < actual.data.length; offset += 4) actual.data[offset] = 129;
  assert.throws(() => compareManagedLinuxPixels(image(), actual), /Sixth changed pixel at \(2, 1\)/);
});

test('a delta of two in any RGB channel fails in either direction', () => {
  for (const channel of [0, 1, 2]) {
    for (const value of [126, 130]) {
      const actual = image();
      actual.data[channel] = value;
      assert.throws(() => compareManagedLinuxPixels(image(), actual), /RGB channel delta 2/);
    }
  }
});

test('alpha must match even when RGB matches', () => {
  const actual = image();
  actual.data[3] = 129;
  assert.throws(() => compareManagedLinuxPixels(image(), actual), /Alpha changed/);
});

test('image dimensions and RGBA lengths must match even if there are no channel changes', () => {
  assert.throws(() => compareManagedLinuxPixels(image(), image(2, 3)), /Screenshot width/);
  assert.throws(() => compareManagedLinuxPixels(image(), image(3, 3)), /Screenshot height/);
  const malformed = { ...image(), data: Buffer.alloc(20, 128) };
  assert.throws(() => compareManagedLinuxPixels(image(), malformed), /RGBA length/);
  assert.throws(() => compareManagedLinuxPixels(malformed, image()), /RGBA length/);
});

test('only approved comparisons in the three managed Linux projects use the shared policy', () => {
  for (const browser of ['chromium', 'firefox', 'webkit']) {
    const runtime = {
      snapshot: 'overview-blue-light.png', project: browser, browser, platform: 'linux',
      version: 'test-version', revisionDirectory: 'test-revision', managed: true, capturingCandidates: false,
    };
    assert.equal(usesManagedLinuxVisualPolicy(runtime), true);
    for (const change of [
      { project: 'edge' }, { project: 'webkit-macos' }, { browser: 'other' }, { platform: 'darwin' },
      { platform: 'win32' }, { managed: false }, { capturingCandidates: true },
    ]) assert.equal(usesManagedLinuxVisualPolicy({ ...runtime, ...change }), false);
  }
});
