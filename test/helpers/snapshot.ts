export interface PngImage {
  width: number;
  height: number;
  data: Buffer;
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
