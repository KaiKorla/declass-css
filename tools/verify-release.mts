// Read-only release validation for documentation delivery. Imports perform no API calls.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { githubAPI, type GitHubRead } from './github-api.mts';
import {
  git, gitOutput, assertAssetChecksums, assertPublishedRelease, releaseContentNames,
  resolveReleaseTag, parseReleaseTag, type ReleaseAssetName, type ReleaseTarget,
} from './release-policy.mts';

async function assertSignedTag(api: ReturnType<typeof githubAPI>, target: ReleaseTarget) {
  const ref = await api.json<{ object: { type: string; sha: string } }>(`/git/ref/tags/${target.tag}`);
  assert.equal(ref?.object.sha, target.tagObject, 'Remote release tag changed after validation');
  assert.equal(ref.object.type, 'tag', 'A signed annotated tag is required');
  const tag = await api.json<{
    sha: string; tag: string; object: { type: string; sha: string };
    verification: { verified: boolean; reason: string; signature: string | null };
  }>(`/git/tags/${target.tagObject}`);
  assert(tag && tag.sha === target.tagObject && tag.tag === target.tag, 'Signed tag identity mismatch');
  assert(tag.object.type === 'commit' && tag.object.sha === target.commit, 'Tag must directly sign the release commit');
  const signature = tag.verification;
  assert(signature?.verified === true && signature.reason === 'valid' && signature.signature?.trim(),
    'GitHub must verify the annotated tag signature');
}

export async function assertMaintainer(api: ReturnType<typeof githubAPI>, environment = process.env) {
  for (const actor of new Set([environment.GITHUB_ACTOR, environment.GITHUB_TRIGGERING_ACTOR || environment.GITHUB_ACTOR])) {
    assert(actor && /^[A-Za-z0-9-]+$/.test(actor), 'A human maintainer login is required');
    const permission = await api.json<{ permission: string; role_name: string; user: { type: string } }>(`/collaborators/${actor}/permission`);
    assert(permission?.user.type === 'User' && (permission.permission === 'admin' || permission.role_name === 'maintain'),
      'Workflow and rerun actors must be human repository admins or maintainers');
  }
}

function required(environment: NodeJS.ProcessEnv, name: string): string {
  const value = environment[name];
  assert(value, `${name} is required`);
  return value;
}

export interface ReleaseProvenance {
  tag: string;
  commit: string;
  tagObject: string;
  runId: number;
  runAttempt: number;
  manifest: string;
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const positiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

export function parseReleaseProvenance(release: unknown, target: ReleaseTarget): ReleaseProvenance {
  assert(record(release) && typeof release.body === 'string', 'Published release must contain native workflow provenance');
  const starts = release.body.match(/<!--\s*declass-css-release\b/g) ?? [];
  const markers = [...release.body.matchAll(/<!-- declass-css-release (\{[^\r\n]*\}) -->/g)];
  assert(starts.length === 1 && markers.length === 1, 'Published release must contain exactly one release provenance marker');
  const proof: unknown = JSON.parse(markers[0]![1]!);
  assert(record(proof), 'Release provenance must be an object');
  assert.equal(proof.tag, target.tag, 'Release provenance tag mismatch');
  assert.equal(proof.commit, target.commit, 'Release provenance commit mismatch');
  assert.equal(proof.tagObject, target.tagObject, 'Release provenance tag object mismatch');
  assert(positiveInteger(proof.runId) && positiveInteger(proof.runAttempt), 'Release provenance requires a native run ID and attempt');
  assert.equal(proof.releaseId, release.id, 'Release provenance ID mismatch');
  assert(typeof proof.manifest === 'string' && /^[a-f0-9]{64}$/.test(proof.manifest), 'Missing verified manifest digest');
  return { tag: target.tag, commit: target.commit, tagObject: target.tagObject,
    runId: proof.runId, runAttempt: proof.runAttempt, manifest: proof.manifest };
}

async function verifyNativeReleaseRun(api: ReturnType<typeof githubAPI>, proof: ReleaseProvenance) {
  const attempt = `/actions/runs/${proof.runId}/attempts/${proof.runAttempt}`;
  const run = await api.json<unknown>(attempt);
  assert(record(run), 'Native release workflow attempt is missing');
  assert.equal(run.id, proof.runId, 'Native release run ID mismatch');
  assert.equal(run.status, 'completed', 'Release workflow must be complete');
  assert.equal(run.conclusion, 'success', 'Release workflow must have succeeded');
  assert.equal(run.event, 'push');
  assert.equal(run.head_branch, proof.tag, 'Wrong release tag');
  assert.equal(run.head_sha, proof.commit, 'Release commit mismatch');
  assert.equal(run.run_attempt, proof.runAttempt, 'Release workflow attempt mismatch');
  const workflow = '.github/workflows/release.yml';
  assert([workflow, `${workflow}@${proof.tag}`, `${workflow}@refs/tags/${proof.tag}`, `${workflow}@${proof.commit}`].includes(run.path as string),
    'Release provenance must identify the tag release workflow');
  assert.equal(run.display_title, `Release ${proof.tag} at ${proof.commit}`, 'Release workflow title must bind the tag and source commit');
  const jobs: Record<string, unknown>[] = [];
  const seen = new Set<number>();
  let total = 0;
  for (let page = 1; page === 1 || jobs.length < total; page++) {
    const result = await api.json<unknown>(`${attempt}/jobs?per_page=100&page=${page}`);
    assert(record(result) && typeof result.total_count === 'number' && Number.isSafeInteger(result.total_count)
      && result.total_count >= 0 && Array.isArray(result.jobs), 'Native workflow jobs response is invalid');
    total = Math.max(total, result.total_count);
    assert(result.jobs.length > 0, 'Native release workflow job evidence is incomplete');
    for (const job of result.jobs) {
      assert(record(job) && positiveInteger(job.id) && typeof job.name === 'string', 'Native release workflow job is invalid');
      assert(!seen.has(job.id), 'Native workflow job pagination repeated a job');
      seen.add(job.id);
      jobs.push(job);
    }
  }
  assert.equal(jobs.length, total, 'Native release workflow job evidence is incomplete');
  for (const name of ['Verify signed release tag', 'Extended CI / Required automated validation',
    'Extended CI / Static and distribution / macos-26', 'Extended CI / Functional Playwright WebKit platform / macos-26',
    `Draft ${proof.tagObject} / ${proof.manifest}`]) {
    const matches = jobs.filter(job => job.name === name);
    assert.equal(matches.length, 1, `Missing or ambiguous release job: ${name}`);
    assert(matches[0]!.status === 'completed' && matches[0]!.conclusion === 'success', `Unsuccessful release job: ${name}`);
  }
}

export async function verifyPublishedRelease(environment: NodeJS.ProcessEnv = process.env, fetcher?: GitHubRead, cwd = process.cwd()) {
  const tag = required(environment, 'RELEASE_TAG');
  const published = environment.GITHUB_EVENT_NAME === 'release';
  if (published) {
    assert.equal(environment.GITHUB_REF, `refs/tags/${tag}`);
    required(environment, 'RELEASE_ID');
  } else {
    assert.equal(environment.GITHUB_EVENT_NAME, 'workflow_dispatch');
    assert.equal(environment.GITHUB_REF, 'refs/heads/main');
  }
  const target = resolveReleaseTag(tag, { cwd, expectedCommit: published ? required(environment, 'GITHUB_SHA') : undefined });
  const api = githubAPI(environment, fetcher);
  return verifyRelease(api, target, environment.RELEASE_ID || undefined, cwd, () => assertMaintainer(api, environment));
}

// Read-only evidence. The caller must authorize the deployment request separately.
export async function verifyLatestStableRelease(environment: NodeJS.ProcessEnv = process.env, fetcher?: GitHubRead, cwd = process.cwd()) {
  const api = githubAPI(environment, fetcher);
  const selected = await latestStable(api);
  const target = resolveReleaseTag(selected.tag, { cwd, expectedCommit: selected.commit });
  return verifyRelease(api, target, selected.id, cwd);
}

export async function latestStable(api: ReturnType<typeof githubAPI>) {
  const release = await api.json<unknown>('/releases/latest');
  assert(record(release) && positiveInteger(release.id) && typeof release.tag_name === 'string'
    && typeof release.target_commitish === 'string' && /^[a-f0-9]{40}$/.test(release.target_commitish),
    'Missing Latest release identity');
  assert(release.draft === false && release.prerelease === false && !parseReleaseTag(release.tag_name).prerelease
    && release.immutable === true && typeof release.published_at === 'string' && Number.isFinite(Date.parse(release.published_at)),
    'Latest must be an immutable published stable release');
  return { tag: release.tag_name, id: release.id, commit: release.target_commitish };
}

async function verifyRelease(
  api: ReturnType<typeof githubAPI>,
  target: ReleaseTarget,
  expectedReleaseId: string | number | undefined,
  cwd: string,
  authorize?: () => Promise<void>,
) {
  const metadata = await api.json<unknown>(`/releases/tags/${encodeURIComponent(target.tag)}`);
  const release = assertPublishedRelease(metadata, target, expectedReleaseId);
  const provenance = parseReleaseProvenance(metadata, target);
  if (authorize) await authorize();
  await assertSignedTag(api, target);
  await verifyNativeReleaseRun(api, provenance);
  const download = async (name: ReleaseAssetName) => {
    const asset = release.assets[name];
    const bytes = await api.bytes(`/releases/assets/${asset.id}`);
    assert.equal(bytes.length, asset.size, `${name}: published asset size mismatch`);
    assert.equal(`sha256:${createHash('sha256').update(bytes).digest('hex')}`, asset.digest, `${name}: GitHub digest mismatch`);
    return bytes;
  };
  const files = new Map(await Promise.all(releaseContentNames.map(async name => [name, await download(name)] as const)));
  const manifest = await download('SHA256SUMS');
  const checksums = new TextDecoder('utf-8', { fatal: true }).decode(manifest);
  assertAssetChecksums(checksums, files);
  assert.equal(createHash('sha256').update(manifest).digest('hex'), provenance.manifest, 'Published manifest differs from extended CI');
  const taggedLicense = gitOutput(['show', `${target.commit}:LICENSE`], cwd);
  assert.deepEqual(Buffer.from(files.get('LICENSE')!), Buffer.from(taggedLicense), 'Release LICENSE must match the tagged source');
  return {
    ...target, releaseId: String(release.id), provenance,
    files, manifest, checksums,
  };
}

async function main() {
  const command = process.argv[2] || 'verify';
  assert(command === 'verify' || command === 'verify-stable', 'Usage: node tools/verify-release.mts [verify|verify-stable]');
  const verified = command === 'verify-stable' ? await verifyLatestStableRelease() : await verifyPublishedRelease();
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, [
    `tag=${verified.tag}`, `commit=${verified.commit}`, `release_id=${verified.releaseId}`,
    `release_run_id=${verified.provenance.runId}`, `release_run_attempt=${verified.provenance.runAttempt}`,
    `control=${git(['rev-parse', 'HEAD'])}`,
    ...(command === 'verify-stable' ? [`tag_object=${verified.tagObject}`, `manifest_sha256=${verified.provenance.manifest}`] : []),
    '',
  ].join('\n'));
  console.log(`Verified published release ${verified.releaseId}: ${verified.tag} at ${verified.commit}, with both licensed CSS assets, LICENSE and SHA256SUMS.`);
}

if (basename(process.argv[1] ?? '') === 'verify-release.mts') {
  main().catch(error => { console.error(error instanceof Error ? error.message : 'Release validation failed'); process.exitCode = 1; });
}
