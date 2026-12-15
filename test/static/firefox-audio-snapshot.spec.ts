import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodeSnapshot } from '../helpers/snapshot.js';
import { compareFirefoxAudioPixels, usesFirefoxAudioException } from '../helpers/firefox-audio-snapshot.js';

const geometry = {
  viewport: { width: 320, height: 900 },
  audio: { x: 16, y: 711, width: 288, height: 40 },
};

function image() {
  const { width, height } = geometry.viewport;
  return { width, height, data: Buffer.alloc(width * height * 4, 255) };
}

function changePixel(target: ReturnType<typeof image>, x: number, y: number) {
  target.data[(y * target.width + x) * 4] = 1;
}

test('the Firefox track permits and reports differences across the exact rectangle', () => {
  const expected = image();
  const actual = image();
  changePixel(expected, 64, 729);
  for (let y = 729; y <= 733; y++) {
    for (let x = 64; x <= 116; x++) changePixel(actual, x, y);
  }
  actual.data[(729 * actual.width + 64) * 4] = 2;
  const expectedBefore = Buffer.from(expected.data);
  const actualBefore = Buffer.from(actual.data);
  const differences = compareFirefoxAudioPixels(expected, actual, geometry);
  expect(differences).toHaveLength(265);
  expect(differences[0]).toEqual({ x: 64, y: 729, red: 1, green: 0, blue: 0, alpha: 0 });
  expect(expected.data.equals(expectedBefore)).toBe(true);
  expect(actual.data.equals(actualBefore)).toBe(true);
});

test('one changed pixel immediately outside each edge blocks the Firefox audio comparison', () => {
  for (const [x, y] of [
    [63, 731], [117, 731], [90, 728], [90, 734],
    [63, 729], [117, 729], [63, 733], [117, 733],
  ]) {
    const actual = image();
    changePixel(actual, x, y);
    expect(() => compareFirefoxAudioPixels(image(), actual, geometry))
      .toThrow(`outside the excluded track at (${x}, ${y})`);
  }
});

test('unexpected viewport, audio bounds or PNG dimensions block the Firefox audio comparison', () => {
  const expected = image();
  const actual = image();
  for (const viewport of [{ width: 321, height: 900 }, { width: 320, height: 899 }]) {
    expect(() => compareFirefoxAudioPixels(expected, actual, { ...geometry, viewport }))
      .toThrow('requires the original viewport and audio control geometry');
  }
  for (const axis of ['x', 'y', 'width', 'height'] as const) {
    const audio = { ...geometry.audio, [axis]: geometry.audio[axis] + 1 };
    expect(() => compareFirefoxAudioPixels(expected, actual, { ...geometry, audio }))
      .toThrow('requires the original viewport and audio control geometry');
  }
  expect(() => compareFirefoxAudioPixels({ ...expected, width: 319 }, actual, geometry))
    .toThrow('Firefox audio screenshot width');
  expect(() => compareFirefoxAudioPixels(expected, { ...actual, height: 901 }, geometry))
    .toThrow('Firefox audio screenshot height');
  for (const data of [actual.data.subarray(4), Buffer.alloc(actual.data.length + 4)]) {
    expect(() => compareFirefoxAudioPixels({ ...expected, data }, actual, geometry))
      .toThrow('Firefox audio screenshot RGBA length');
    expect(() => compareFirefoxAudioPixels(expected, { ...actual, data }, geometry))
      .toThrow('Firefox audio screenshot RGBA length');
  }
});

for (const snapshot of ['media-controls-dark.png', 'media-controls-light.png']) {
  test(`only managed Linux Firefox at the pinned revision can exclude the track in ${snapshot}`, () => {
    const runtime = {
      snapshot, project: 'firefox', browser: 'firefox', platform: 'linux',
      version: '157.0', revisionDirectory: 'firefox-1555', managed: true, capturingCandidates: false,
    };
    expect(usesFirefoxAudioException(runtime)).toBe(true);
    for (const change of [
      { snapshot: 'media-light.png' }, { snapshot: 'media-dark.png' }, { snapshot: 'media-controls-auto.png' },
      { snapshot: `other/${snapshot}` }, { snapshot: `${snapshot}.bak` },
      { project: 'webkit' }, { browser: 'chromium' }, { platform: 'darwin' }, { platform: 'win32' },
      { version: '157.0.1' }, { revisionDirectory: 'firefox-1556' },
      { managed: false }, { capturingCandidates: true },
    ]) expect(usesFirefoxAudioException({ ...runtime, ...change })).toBe(false);
  });
}

test('the archived Firefox light capture passes only with the exact track excluded', () => {
  const expected = decodeSnapshot(readFileSync(join(__dirname,
    '../baselines/browser/visual.spec.ts/firefox-linux/media-controls-light.png')));
  const actual = { ...expected, data: Buffer.from(expected.data) };

  // Replay the 206 changed pixels without storing another screenshot. Check
  // the full decoded RGBA digest of the archived failure before comparison.
  const paint = (x: number, y: number, rgba: number) =>
    actual.data.writeUInt32BE(rgba, (y * actual.width + x) * 4);
  for (let y = 729; y <= 733; y++) {
    const edge = y === 729 || y === 733;
    const knob = y === 731 ? 0xf8f8f8ff : 0xe3e3e3ff;
    if (!edge) paint(64, y, knob);
    paint(76, y, edge ? 0xa9a9a9ff : knob);
    paint(77, y, 0x040505ff);
    for (let x = 78; x <= 81; x++) paint(x, y, 0x050606ff);
    const end = edge ? 115 : 116;
    for (let x = 82; x < end; x++) paint(x, y, 0x060707ff);
    paint(end, y, edge ? 0x0b0c0cff : y === 731 ? 0x070808ff : 0x0b0b0cff);
  }
  expect(createHash('sha256').update(actual.data).digest('hex'))
    .toBe('783ec04557d376bf08feaea15e71ac805bb232ade5e11cde4a7e39a7e4283d9d');
  expect(compareFirefoxAudioPixels(expected, actual, geometry)).toHaveLength(206);
  actual.data[(731 * actual.width + 117) * 4 + 3] ^= 1;
  expect(() => compareFirefoxAudioPixels(expected, actual, geometry))
    .toThrow('outside the excluded track at (117, 731)');
});
