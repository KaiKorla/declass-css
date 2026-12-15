export interface PngImage {
  width: number;
  height: number;
  data: Buffer;
}

// Signed channel differences use actual minus reference.
export function pixelDifference(expected: PngImage, actual: PngImage, offset: number) {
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

export interface SnapshotRuntime {
  snapshot: string;
  project: string;
  browser: string;
  platform: string;
  version: string;
  revisionDirectory: string;
  managed: boolean;
  capturingCandidates: boolean;
}
