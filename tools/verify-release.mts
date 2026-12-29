// Read-only release validation for documentation delivery. Imports perform no API calls.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import {
  gitOutput, assertAssetChecksums, assertPublishedRelease, releaseContentNames,
  resolveReleaseTag, parseReleaseTag, type ReleaseAssetName, type ReleaseTarget,
} from './release-policy.mts';

export type GitHubRead = (url: URL, accept: string) => Promise<Response>;

// gh owns authentication, redirects and binary transfer. Tests inject offline responses.
function githubAPI(environment = process.env, request?: GitHubRead) {
  const repository = environment.GITHUB_REPOSITORY ?? '';
  assert(/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(repository), 'Invalid GitHub repository');
  const token = environment.GH_TOKEN || environment.GITHUB_TOKEN;
  assert(token, 'The built-in GitHub token is required');
  assert(!environment.GITHUB_API_URL || environment.GITHUB_API_URL === 'https://api.github.com', 'Only the GitHub.com API is supported');
  const root = `https://api.github.com/repos/${repository}`;
  const read: GitHubRead = request ?? (async (url, accept) => {
    const { stdout } = await promisify(execFile)('gh', [
      'api', '--method', 'GET', '--hostname', 'github.com', url.pathname.slice(1) + url.search,
      '-H', `Accept: ${accept}`, '-H', 'X-GitHub-Api-Version: 2022-11-28',
    ], { env: { ...environment, GH_TOKEN: token }, encoding: 'buffer', timeout: 30_000, maxBuffer: 16 * 1024 * 1024 });
    return new Response(new Uint8Array(stdout));
  });
  async function response(suffix: string, accept?: string) {
    assert(suffix.startsWith('/') && !suffix.includes('..'), 'Invalid repository API path');
    const result = await read(new URL(root + suffix), accept ?? 'application/vnd.github+json');
    assert(result.ok, `GitHub API request failed: GET ${suffix} (HTTP ${result.status})`);
    return result;
  }
  return {
    repository,
    async json<T = unknown>(suffix: string): Promise<T> {
      const result = await response(suffix);
      return await result.json() as T;
    },
    async bytes(suffix: string) {
      const result = await response(suffix, 'application/octet-stream');
      return new Uint8Array(await result.arrayBuffer());
    },
  };
}

async function assertSignedTag(api: API, target: ReleaseTarget) {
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

type API = ReturnType<typeof githubAPI>;

// Native dispatch allows writers too. Recovery and publication require a human maintainer.
async function assertMaintainer(api: API, actor: unknown) {
  assert(typeof actor === 'string' && /^[A-Za-z0-9-]+$/.test(actor), 'A human maintainer login is required');
  const role = await api.json<{ permission: string; role_name: string; user: { type: string } }>(`/collaborators/${actor}/permission`);
  assert(role.user.type === 'User' && (role.permission === 'admin' || role.role_name === 'maintain'),
    'A human repository admin or maintainer is required');
}

interface ReleaseProvenance {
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

function parseReleaseProvenance(release: { id: number; body: string }, target: ReleaseTarget): ReleaseProvenance {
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

async function verifyNativeReleaseRun(api: API, proof: ReleaseProvenance) {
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

// A relay supplies a notification identity, never an asset selector.
async function publication(api: API, runId: string) {
  assert(/^[1-9][0-9]*$/.test(runId), 'Invalid release notification run ID');
  const attempt = `/actions/runs/${runId}/attempts/1`;
  const run = await api.json(attempt);
  const workflow = '.github/workflows/docs.yml';
  assert(record(run) && String(run.id) === runId && run.run_attempt === 1 && run.event === 'release'
    && record(run.head_repository) && run.head_repository.full_name === api.repository
    && typeof run.head_branch === 'string' && !parseReleaseTag(run.head_branch).prerelease
    && typeof run.head_sha === 'string' && /^[a-f0-9]{40}$/.test(run.head_sha), 'Invalid release notification');
  const tag = run.head_branch;
  const commit = run.head_sha;
  assert([workflow, `${workflow}@${tag}`, `${workflow}@refs/tags/${tag}`, `${workflow}@${commit}`].includes(String(run.path)));
  assert(record(run.actor) && run.actor.type === 'User' && record(run.triggering_actor) && run.triggering_actor.type === 'User');
  for (const actor of new Set([run.actor.login, run.triggering_actor.login])) await assertMaintainer(api, actor);
  const jobs = await api.json(`${attempt}/jobs?per_page=100`);
  assert(record(jobs) && Array.isArray(jobs.jobs) && jobs.total_count === jobs.jobs.length, 'Incomplete notification evidence');
  const matches = jobs.jobs.filter(job => record(job)
    && typeof job.name === 'string' && job.name.startsWith(`Stable notification ${tag} / `) && job.name.endsWith(` / ${commit}`));
  assert(matches.length === 1 && matches[0].status === 'completed' && matches[0].conclusion === 'success',
    'Missing or ambiguous successful stable notification');
  const id = Number(matches[0].name.split(' / ')[1]);
  assert(positiveInteger(id) && matches[0].name === `Stable notification ${tag} / ${id} / ${commit}`, 'Invalid notification identity');
  return { tag, commit, id };
}

export async function verifyLatestStableRelease(environment: NodeJS.ProcessEnv = process.env, fetcher?: GitHubRead, cwd = process.cwd()) {
  const api = githubAPI(environment, fetcher);
  const notice = environment.RELEASE_RUN_ID ? await publication(api, environment.RELEASE_RUN_ID) : undefined;
  const selected = await latestStable(api);
  if (notice && notice.tag === selected.tag) assert.deepEqual(notice, selected, 'Publication identity changed');
  if (notice && notice.tag !== selected.tag) {
    // A delayed notification must prove its own publication before reconciling Latest.
    await verifyRelease(api, resolveReleaseTag(notice.tag, { cwd, expectedCommit: notice.commit }), notice.id, cwd);
  }
  const target = resolveReleaseTag(selected.tag, { cwd, expectedCommit: selected.commit });
  return verifyRelease(api, target, selected.id, cwd);
}

async function latestStable(api: API) {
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
  api: API,
  target: ReleaseTarget,
  expectedReleaseId: number,
  cwd: string,
) {
  const metadata = await api.json<unknown>(`/releases/tags/${encodeURIComponent(target.tag)}`);
  assert(!target.prerelease, 'A stable tag is required');
  const release = assertPublishedRelease(metadata, target, expectedReleaseId);
  assert(record(metadata) && typeof metadata.body === 'string', 'Published release must contain workflow provenance');
  const provenance = parseReleaseProvenance({ id: release.id, body: metadata.body }, target);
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
    notes: createHash('sha256').update(metadata.body).digest('hex'),
    files, manifest, checksums, cssDigest: release.assets['declass.min.css'].digest.slice(7),
  };
}
