import { expect, test as base } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  finalizeVisualCandidates, inspectVisualCandidates, visualSnapshotNames, writeVisualCandidateManifest,
} from '../helpers/visual-candidates.js';

const test = base.extend<{ candidateRoot: string }>({
  candidateRoot: async ({}, use) => {
    const root = mkdtempSync(join(tmpdir(), 'declass candidate inventory-'));
    try { await use(root); }
    finally { rmSync(root, { recursive: true, force: true }); }
  },
});

// Only PNG signature/IHDR bytes are needed to exercise the inventory's header probe.
function header(width: number, height: number) {
  const bytes = Buffer.alloc(33);
  Buffer.from('89504e470d0a1a0a', 'hex').copy(bytes);
  bytes.writeUInt32BE(13, 8);
  bytes.write('IHDR', 12, 'ascii');
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

function writeInventory(root: string, project = 'chromium') {
  const directory = join(root, 'snapshots/browser/visual.spec.ts', `${project}-linux`);
  mkdirSync(directory, { recursive: true });
  for (const image of visualSnapshotNames) writeFileSync(join(directory, image.name), header(image.width, image.height));
  return directory;
}

test('inventory requires the exact engine paths, count, dimensions and SHA-256 bytes', ({ candidateRoot }) => {
  writeInventory(candidateRoot);
  const inventory = inspectVisualCandidates(candidateRoot, 'chromium');
  expect(inventory.errors).toEqual([]);
  expect(inventory.files).toHaveLength(20);
  const overview = inventory.files.find(file => file.path.endsWith('/overview-blue-light.png'))!;
  expect(overview).toMatchObject({ width: 1024, height: 900, bytes: 33 });
  expect(overview.sha256).toBe(createHash('sha256').update(header(1024, 900)).digest('hex'));
  expect(inventory.files.find(file => file.path.endsWith('/forms-focus-dark.png'))).toMatchObject({ width: 320, height: 900 });
});

test('missing and unexpected screenshots cannot satisfy the expected count', ({ candidateRoot }) => {
  const directory = writeInventory(candidateRoot);
  rmSync(join(directory, 'overview-blue-light.png'));
  writeFileSync(join(directory, 'unexpected.png'), header(1024, 900));
  const inventory = inspectVisualCandidates(candidateRoot, 'chromium');
  expect(inventory.files).toHaveLength(19);
  expect(inventory.errors).toEqual(expect.arrayContaining([
    expect.stringContaining('Missing candidate: snapshots/browser/visual.spec.ts/chromium-linux/overview-blue-light.png'),
    expect.stringContaining('Unexpected candidate path:'), expect.stringContaining('Expected 20 candidate PNGs; found 19'),
  ]));
});

test('wrong viewport dimensions and malformed PNG headers remain blocking', ({ candidateRoot }) => {
  const directory = writeInventory(candidateRoot);
  writeFileSync(join(directory, 'overview-blue-light.png'), header(1280, 900));
  writeFileSync(join(directory, 'forms-focus-dark.png'), Buffer.from('not a PNG'));
  const inventory = inspectVisualCandidates(candidateRoot, 'chromium');
  expect(inventory.errors).toEqual(expect.arrayContaining([
    expect.stringContaining('Wrong dimensions:'), expect.stringContaining('Invalid PNG header:'),
  ]));
  expect(inventory.errors.some(error => error.includes('expected 1024x900'))).toBe(true);
});

test('another engine directory and nested or renamed paths cannot replace expected candidates', ({ candidateRoot }) => {
  const directory = writeInventory(candidateRoot, 'firefox');
  const nested = join(directory, 'nested', 'overview-blue-light.png');
  mkdirSync(dirname(nested));
  writeFileSync(nested, header(1024, 900));
  const inventory = inspectVisualCandidates(candidateRoot, 'chromium');
  expect(inventory.files).toEqual([]);
  expect(inventory.errors.filter(error => error.startsWith('Unexpected candidate path:'))).toHaveLength(21);
  expect(inventory.errors.filter(error => error.startsWith('Missing candidate:'))).toHaveLength(20);
});

test('changed image bytes change checksums and successful capture remains unapproved', ({ candidateRoot }) => {
  const directory = writeInventory(candidateRoot);
  const before = inspectVisualCandidates(candidateRoot, 'chromium');
  const bytes = header(1024, 900);
  bytes[32] = 1;
  writeFileSync(join(directory, 'overview-blue-light.png'), bytes);
  const after = inspectVisualCandidates(candidateRoot, 'chromium');
  expect(after.files.find(file => file.path.endsWith('/overview-blue-light.png'))!.sha256)
    .not.toBe(before.files.find(file => file.path.endsWith('/overview-blue-light.png'))!.sha256);
  const manifest = writeVisualCandidateManifest(candidateRoot, 'success', after, { sourceSha: 'a'.repeat(40) }, []);
  expect(manifest).toMatchObject({ status: 'HUMAN REVIEW REQUIRED', complete: true, generatedCount: 20 });
  expect(readFileSync(join(candidateRoot, 'SHA256SUMS'), 'utf8')).toContain(`${createHash('sha256').update(bytes).digest('hex')}  snapshots/`);
});

test('failed capture writes a diagnostic manifest even with missing environment and screenshots', async ({ candidateRoot }) => {
  const manifest = await finalizeVisualCandidates(candidateRoot, { PROJECT: 'chromium', CANDIDATE_CAPTURE_OUTCOME: 'failure' });
  expect(manifest).toMatchObject({ status: 'HUMAN REVIEW REQUIRED', complete: false, captureOutcome: 'failure', generatedCount: 0 });
  expect(manifest.errors).toEqual(expect.arrayContaining([
    'Candidate capture outcome: failure',
    'Candidate provenance requires a GitHub-hosted Linux manual extended dispatch',
    expect.stringContaining('DECLASS_SOURCE_SHA'),
    expect.stringContaining('Candidate capture report'),
  ]));
  expect(JSON.parse(readFileSync(join(candidateRoot, 'test/visual-candidates/manifest.json'), 'utf8'))).toEqual(manifest);
});
