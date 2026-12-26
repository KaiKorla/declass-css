// Fail-closed release policy. Git reads and pure assertions only; never publish or alter tags.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

// Release and generated-site verification still check downloaded or emitted bytes.
export function licenseBanner(license: string): string {
  assert(license.startsWith('MIT License\n') && license.endsWith('\n') && !license.includes('\r'),
    'LICENSE must retain its canonical LF text');
  assert(!license.includes('*/'), 'LICENSE must fit in a CSS comment');
  return `/*!\n${license}*/\n`;
}

export function assertLicensedCSS(bytes: Uint8Array, license: string): void {
  const css = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const banner = licenseBanner(license);
  assert(css.startsWith(banner), 'Standalone CSS must begin with the complete unchanged LICENSE');
  assert.equal(css.indexOf(banner, banner.length), -1, 'Standalone CSS must contain only one license banner');
  assert(css.slice(banner.length).trim().length > 0, 'Licensed CSS must contain stylesheet rules');
}

export interface ReleaseTag {
  tag: string;
  prerelease: boolean;
}

export interface ReleaseTarget extends ReleaseTag {
  commit: string;
  tagObject: string;
}

interface StableReleaseSelection {
  id: number;
  tag: string;
  commit: string;
}

export interface ResolveReleaseOptions {
  cwd?: string;
  expectedCommit?: string;
  mainRef?: string;
}

export const releaseContentNames = ['declass.css', 'declass.min.css', 'LICENSE'] as const;
export const releaseAssetNames = [...releaseContentNames, 'SHA256SUMS'] as const;
export type ReleaseAssetName = typeof releaseAssetNames[number];

export interface ReleaseAsset {
  id: number;
  name: ReleaseAssetName;
  size: number;
  state: 'uploaded';
}

export interface ValidatedRelease extends ReleaseTag {
  id: number;
  commit: string;
  assets: Record<ReleaseAssetName, ReleaseAsset>;
}

const completeCommit = (value: unknown): value is string =>
  typeof value === 'string' && value.length === 40 && /^[0-9a-f]{40}$/.test(value);
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const positiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const publicationTimestamp = (value: unknown): boolean =>
  typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));

export function parseReleaseTag(tag: string): ReleaseTag {
  assert.equal(typeof tag, 'string', 'Release tag must be a string');
  const match = /^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(tag);
  assert(match && match[0] === tag, 'Release tag must be vMAJOR.MINOR.PATCH with an optional SemVer prerelease; build metadata is forbidden');
  const prerelease = match[4];
  if (prerelease !== undefined) {
    for (const identifier of prerelease.split('.')) {
      assert(!/^0[0-9]+$/.test(identifier), 'Numeric prerelease identifiers must not have leading zeroes');
    }
  }
  return { tag, prerelease: prerelease !== undefined };
}

export function compareStableVersions(tag: string, current: string): number {
  assert(!parseReleaseTag(tag).prerelease && !parseReleaseTag(current).prerelease, 'Expected stable release tags');
  const currentParts = current.slice(1).split('.');
  for (const [index, part] of tag.slice(1).split('.').entries()) {
    const candidate = BigInt(part);
    const incumbent = BigInt(currentParts[index]!);
    if (candidate !== incumbent) return candidate > incumbent ? 1 : -1;
  }
  return 0;
}

export async function selectHighestStableRelease(inventory: AsyncIterable<unknown> | Iterable<unknown>): Promise<StableReleaseSelection> {
  const ids = new Set<number>();
  const tags = new Set<string>();
  let highest: StableReleaseSelection | undefined;
  for await (const release of inventory) {
    assert(record(release) && positiveInteger(release.id) && typeof release.draft === 'boolean',
      'Invalid release inventory record');
    assert(!ids.has(release.id), `Duplicate release ID in inventory: ${release.id}`);
    ids.add(release.id);
    if (release.draft) continue;

    assert(typeof release.tag_name === 'string' && typeof release.prerelease === 'boolean'
      && publicationTimestamp(release.published_at), `Invalid published release inventory record: ${release.id}`);
    const { tag, prerelease } = parseReleaseTag(release.tag_name);
    assert.equal(release.prerelease, prerelease, `Release prerelease flag disagrees with tag ${tag}`);
    assert(!tags.has(tag), `Duplicate published release tag in inventory: ${tag}`);
    tags.add(tag);
    if (prerelease) continue;

    assert(typeof release.target_commitish === 'string', `Missing target commit for stable release ${tag}`);
    if (!highest || compareStableVersions(tag, highest.tag) > 0) {
      highest = { id: release.id, tag, commit: release.target_commitish };
    }
  }
  assert(highest, 'No published stable release in the GitHub release inventory');
  return highest;
}

export function git(args: string[], cwd?: string): string {
  return gitOutput(args, cwd).trim();
}

export function gitOutput(args: string[], cwd?: string): string {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8', timeout: 15_000, maxBuffer: 1024 * 1024 });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `Git release validation failed (${args[0]})`);
  return result.stdout;
}

function checkedTarget(target: ReleaseTarget): ReleaseTag {
  const parsed = parseReleaseTag(target.tag);
  assert.equal(target.prerelease, parsed.prerelease, 'Target prerelease state must agree with its tag');
  assert(completeCommit(target.commit), 'Target commit must be a complete lowercase 40-character SHA');
  return parsed;
}

export function resolveReleaseTag(tag: string, options: ResolveReleaseOptions = {}): ReleaseTarget {
  const parsed = parseReleaseTag(tag);
  if (options.expectedCommit !== undefined) {
    assert(completeCommit(options.expectedCommit), 'Expected commit must be a complete lowercase 40-character SHA');
  }
  // Fully qualified refs forbid branch fallback; --end-of-options protects revision arguments.
  const ref = `refs/tags/${tag}`;
  const tagObject = git(['rev-parse', '--verify', '--end-of-options', ref], options.cwd);
  const commit = git(['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`], options.cwd);
  assert(completeCommit(tagObject) && completeCommit(commit), 'Release refs must resolve to complete SHA-1 object IDs');
  assert.notEqual(tagObject, commit, 'A signed annotated tag is required');
  if (options.expectedCommit !== undefined) {
    assert.equal(commit, options.expectedCommit, 'Release tag does not match the expected commit');
  }
  const main = git(['rev-parse', '--verify', '--end-of-options', `${options.mainRef ?? 'refs/remotes/origin/main'}^{commit}`], options.cwd);
  git(['merge-base', '--is-ancestor', commit, main], options.cwd);
  return { ...parsed, commit, tagObject };
}

function assertReleaseMetadata(
  release: unknown,
  target: ReleaseTarget,
  expectedReleaseId: string | number | undefined,
  state: 'draft' | 'published',
): ValidatedRelease {
  checkedTarget(target);
  assert(record(release), 'Release metadata must be an object');
  assert(positiveInteger(release.id), 'Release must have a positive safe integer ID');
  if (expectedReleaseId !== undefined) {
    const expected = typeof expectedReleaseId === 'string' && /^[1-9][0-9]*$/.test(expectedReleaseId)
      && String(Number(expectedReleaseId)) === expectedReleaseId
      ? Number(expectedReleaseId) : expectedReleaseId;
    assert(positiveInteger(expected), 'Expected release ID must be a positive safe integer');
    assert.equal(release.id, expected, 'Release ID does not match the authorized release');
  }
  if (state === 'published') {
    assert.equal(release.draft, false, 'Draft releases cannot deploy documentation');
    assert.equal(release.immutable, true, 'Only immutable published releases can deploy documentation');
    assert(publicationTimestamp(release.published_at),
      'Release must have a valid publication timestamp');
  } else {
    assert.equal(release.draft, true, 'Release must remain a draft before publication');
    assert.equal(release.published_at, null, 'A release draft must not have a publication timestamp');
  }
  assert.equal(release.tag_name, target.tag, 'Release tag does not match the validated tag');
  assert.equal(release.target_commitish, target.commit, 'Release must bind the complete target SHA; moved tags are rejected');
  assert.equal(release.prerelease, target.prerelease, 'Release prerelease state does not match the tag');
  assert(Array.isArray(release.assets), 'Release must list uploaded assets');
  const assets = {} as Record<ReleaseAssetName, ReleaseAsset>;
  const ids = new Set<number>();
  for (const name of releaseAssetNames) {
    const matching: unknown[] = release.assets.filter((asset: unknown) => record(asset) && asset.name === name);
    assert.equal(matching.length, 1, `Release must contain exactly one ${name} asset`);
    const asset = matching[0];
    assert(record(asset), `${name} asset metadata must be an object`);
    assert(positiveInteger(asset.id) && !ids.has(asset.id), `${name} must have a unique positive asset ID`);
    assert(positiveInteger(asset.size), `${name} must be nonempty`);
    assert.equal(asset.state, 'uploaded', `${name} upload must be complete`);
    ids.add(asset.id);
    assets[name] = { id: asset.id, name, size: asset.size, state: 'uploaded' };
  }
  assert.equal(release.assets.length, releaseAssetNames.length, 'Unexpected release attachment');
  return { id: release.id, tag: target.tag, commit: target.commit, prerelease: target.prerelease, assets };
}

export function assertPublishedRelease(
  release: unknown,
  target: ReleaseTarget,
  expectedReleaseId?: string | number,
): ValidatedRelease {
  return assertReleaseMetadata(release, target, expectedReleaseId, 'published');
}

export function assertReleaseDraft(
  release: unknown,
  target: ReleaseTarget,
  expectedReleaseId?: string | number,
): ValidatedRelease {
  return assertReleaseMetadata(release, target, expectedReleaseId, 'draft');
}

export function assertAssetChecksums(checksumText: string, files: ReadonlyMap<string, Uint8Array>): void {
  assert.equal(typeof checksumText, 'string', 'SHA256SUMS must be text');
  assert.equal(files.size, releaseContentNames.length, 'Checksum validation requires both CSS files and LICENSE');
  const rows = checksumText.replaceAll('\r\n', '\n').split('\n');
  if (rows.at(-1) === '') rows.pop();
  assert.equal(rows.length, releaseContentNames.length, 'SHA256SUMS must contain exactly three rows');
  const seen = new Set<string>();
  for (const row of rows) {
    const match = /^([0-9a-fA-F]{64}) [ *](declass(?:\.min)?\.css|LICENSE)$/.exec(row);
    assert(match && match[0] === row, 'SHA256SUMS rows must name a required release file and its full SHA-256');
    const digest = match[1]!;
    const name = match[2]!;
    assert(!seen.has(name), 'SHA256SUMS must not repeat a filename');
    seen.add(name);
    const bytes = files.get(name);
    assert(bytes instanceof Uint8Array && bytes.length > 0, `${name} must be present and nonempty`);
    if (name !== 'LICENSE') {
      assert(!/@import\b/i.test(new TextDecoder('utf-8', { fatal: true }).decode(bytes)), `${name} must have no CSS imports`);
    }
    assert.equal(createHash('sha256').update(bytes).digest('hex'), digest.toLowerCase(), `${name} checksum does not match`);
  }
  assert(releaseContentNames.every(name => seen.has(name)), 'SHA256SUMS must cover both required stylesheets and LICENSE');
}

export function assertLicensedRelease(files: ReadonlyMap<string, Uint8Array>, license: string): void {
  const standalone = files.get('LICENSE');
  assert(standalone instanceof Uint8Array, 'Release must include LICENSE');
  assert.deepEqual(Buffer.from(standalone), Buffer.from(license), 'Release LICENSE must match the authorized source exactly');
  for (const name of ['declass.css', 'declass.min.css']) {
    const css = files.get(name);
    assert(css instanceof Uint8Array, `${name} must be present`);
    assertLicensedCSS(css, license);
  }
}
