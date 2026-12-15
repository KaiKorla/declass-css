import { test } from '@playwright/test';
import assert from 'node:assert/strict';
import { compareChromiumOverlayPixels, usesChromiumOverlayException } from '../helpers/chromium-overlay-snapshot.js';

function image(width = 320, height = 900) {
  return { width, height, data: Buffer.alloc(width * height * 4, 128) };
}

test('Chromium overlay counts changed pixels once across RGB and preserves both inputs', () => {
  const expected = image();
  const actual = image();
  assert.equal(compareChromiumOverlayPixels(expected, actual), 0);
  actual.data.set([127, 129, 127], 0);
  assert.equal(compareChromiumOverlayPixels(expected, actual), 1);
  actual.data.set([129, 127, 129], actual.data.length - 4);
  const before = Buffer.from(actual.data);
  assert.equal(compareChromiumOverlayPixels(expected, actual), 2);
  assert.ok(actual.data.equals(before));
  assert.ok(expected.data.equals(image().data));
});

test('one RGB channel changing by two in either direction fails even at a single pixel', () => {
  for (const channel of [0, 1, 2]) {
    for (const value of [126, 130]) {
      const actual = image();
      actual.data[channel] = value;
      assert.throws(() => compareChromiumOverlayPixels(image(), actual), /RGB channel delta 2/);
    }
  }
});

test('a third changed pixel fails even when every RGB delta is one', () => {
  const actual = image();
  actual.data[0] = 127;
  actual.data[5] = 129;
  actual.data[actual.data.length - 2] = 127;
  assert.throws(() => compareChromiumOverlayPixels(image(), actual), /Third changed pixel/);
});

test('alpha changes and malformed RGBA data always fail', () => {
  const actual = image();
  actual.data[3] = 129;
  assert.throws(() => compareChromiumOverlayPixels(image(), actual), /Alpha changed/);
  actual.data = actual.data.subarray(0, -4);
  assert.throws(() => compareChromiumOverlayPixels(image(), actual), /RGBA length/);
});

test('both overlays require 320 by 900 even if both images have the same wrong dimensions', () => {
  for (const invalid of [image(321, 900), image(320, 899), image(900, 320)]) {
    const dimensions = /screenshot (width|height)/;
    assert.throws(() => compareChromiumOverlayPixels(image(), invalid), dimensions);
    assert.throws(() => compareChromiumOverlayPixels(invalid, image()), dimensions);
    assert.throws(() => compareChromiumOverlayPixels(invalid, invalid), dimensions);
  }
});

test('only the two approved managed Linux Chromium dark overlays use this comparison', () => {
  const runtime = {
    snapshot: 'dialog-dark.png', project: 'chromium', browser: 'chromium', platform: 'linux',
    version: '156.0.8078.4', revisionDirectory: 'chromium-1248', managed: true, capturingCandidates: false,
  };
  for (const snapshot of ['dialog-dark.png', 'popover-dark.png']) {
    for (const revisionDirectory of ['chromium-1248', 'chromium_headless_shell-1248']) {
      assert.equal(usesChromiumOverlayException({ ...runtime, snapshot, revisionDirectory }), true);
    }
  }
  for (const change of [
    { snapshot: 'dialog-light.png' }, { snapshot: 'popover-light.png' }, { snapshot: 'media-controls-dark.png' },
    { snapshot: 'other/dialog-dark.png' }, { project: 'edge' }, { browser: 'webkit' }, { platform: 'darwin' },
    { version: '156.0.8078.5' }, { revisionDirectory: 'chromium-1249' },
    { managed: false }, { capturingCandidates: true },
  ]) assert.equal(usesChromiumOverlayException({ ...runtime, ...change }), false);
});
