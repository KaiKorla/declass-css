// Only trusted main controls run with write access. Never execute the downloaded distribution.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFile, lstat, readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { githubAPI } from './github-api.mts';
import { assertAssetChecksums, assertReleaseDraft, releaseAssetNames, releaseContentNames } from './release-policy.mts';
import { assertMaintainer, assertSignedTag, runURL, targetFromEnvironment } from './release-control.mts';

type GitHubRelease = { id: number; name: string; upload_url: string; tag_name: string; target_commitish: string; draft: boolean; prerelease: boolean; assets: unknown[]; body: string };

export async function createDraft(environment: NodeJS.ProcessEnv = process.env, fetcher: typeof fetch = fetch) {
  const target = targetFromEnvironment(environment);
  const validationURL = runURL(environment);
  assert.equal(environment.RELEASE_CHECKS_RESULT, 'success', 'All required release checks must pass');
  assert.equal(environment.VALIDATED_COMMIT, target.commit, 'Required checks did not validate the release commit');
  assert.equal(environment.CI_VALIDATION_URL, validationURL, 'CI evidence must be from this workflow attempt');
  assert.equal(environment.TAG_VALIDATION_ATTEMPT, environment.GITHUB_RUN_ATTEMPT, 'Rerun all release jobs together');
  const api = githubAPI(environment, fetcher);
  assert.equal(environment.GITHUB_EVENT_NAME, 'push');
  assert.equal(environment.GITHUB_REF, `refs/tags/${target.tag}`);
  assert.equal(environment.GITHUB_SHA, target.commit);
  const runId = Number(environment.GITHUB_RUN_ID);
  const runAttempt = Number(environment.GITHUB_RUN_ATTEMPT);
  assert(Number.isSafeInteger(runId) && Number.isSafeInteger(runAttempt), 'Invalid workflow run identity');
  const directory = resolve(environment.RELEASE_CANDIDATE_DIR || 'candidate');
  for (const name of releaseAssetNames) {
    assert((await lstat(resolve(directory, name))).isFile(), `${name} must be a regular candidate file`);
  }
  const bytes = new Map(await Promise.all(releaseAssetNames.map(async name => [name, await readFile(resolve(directory, name))] as const)));
  const content = new Map(releaseContentNames.map(name => [name, bytes.get(name)!]));
  const manifest = bytes.get('SHA256SUMS')!;
  assertAssetChecksums(manifest.toString('utf8'), content);
  assert.deepEqual(content.get('LICENSE'), await readFile('LICENSE'), 'Release LICENSE must match trusted main');
  const digest = createHash('sha256').update(manifest).digest('hex');
  assert.equal(digest, environment.MANIFEST_SHA256, 'Manifest differs from the cross-platform CI result');
  const notes = [
    `# declass-css ${target.tag}`, '',
    `[Tagged source](https://github.com/${api.repository}/tree/${target.tag}) at commit \`${target.commit}\`.`,
    `[Extended CI](${validationURL}) compared reproducible builds across Linux, macOS and Windows and checked approved visual references.`, '',
    'Link either standalone stylesheet. Include the accompanying complete LICENSE when redistributing either file.', '',
    '| Asset | Bytes | SHA-256 |', '| --- | ---: | --- |',
    ...releaseAssetNames.map(name => {
      const file = bytes.get(name)!;
      return `| ${name} | ${file.length} | \`${createHash('sha256').update(file).digest('hex')}\` |`;
    }), '',
  ].join('\n');

  await assertMaintainer(api, environment);
  const pending = `INCOMPLETE — DO NOT PUBLISH ${target.tag}`;
  // List with write access because drafts can appear under a placeholder tag.
  for (let page = 1; ; page++) {
    const releases = await api.json<Pick<GitHubRelease, 'tag_name' | 'draft' | 'name'>[]>(`/releases?per_page=100&page=${page}`);
    assert(Array.isArray(releases), 'Cannot check for an existing release');
    assert(!releases.some(release => release.tag_name === target.tag
      || (release.draft === true && (release.name === pending || release.name === target.tag))),
      'A draft or release already exists for this tag');
    if (releases.length < 100) break;
  }
  await assertSignedTag(api, target);
  const warning = `**${pending}**\n\nAsset verification is incomplete. Check the [release run](${validationURL}) before taking any action.`;
  const draft = await api.json<GitHubRelease>('/releases', { method: 'POST', body: {
    tag_name: target.tag, target_commitish: target.commit, name: pending,
    body: warning,
    draft: true, prerelease: target.prerelease,
  } });
  assert(draft && Number.isSafeInteger(draft.id) && draft.id > 0 && draft.draft === true
    && draft.tag_name === target.tag && draft.target_commitish === target.commit, 'GitHub did not create the requested bound draft');
  assert.equal(new URL(draft.upload_url.split('{')[0]!).pathname, `/repos/${api.repository}/releases/${draft.id}/assets`,
    'The upload URL must belong to the newly created draft');
  const uploadedIds = new Map<string, number>();
  for (const name of releaseAssetNames) {
    const file = bytes.get(name)!;
    const uploaded = await api.upload(draft.upload_url, name, file);
    assert(uploaded.name === name && uploaded.state === 'uploaded' && uploaded.size === file.length, `${name} upload is incomplete`);
    assert.equal(uploaded.digest, `sha256:${createHash('sha256').update(file).digest('hex')}`, `${name} uploaded digest differs`);
    assert(Number.isSafeInteger(uploaded.id) && uploaded.id > 0, 'Invalid uploaded asset ID');
    const downloaded = await api.bytes(`/releases/assets/${uploaded.id}`);
    assert.deepEqual(downloaded, new Uint8Array(file), `${name} uploaded bytes differ from the reviewed candidate`);
    uploadedIds.set(name, uploaded.id);
  }
  const completeDraft = await api.json<GitHubRelease>(`/releases/${draft.id}`);
  const uploadedDraft = assertReleaseDraft(completeDraft, target, draft.id);
  assert.equal(completeDraft?.body, warning, 'Draft changed during asset upload');
  for (const name of releaseAssetNames) {
    assert.equal(uploadedDraft.assets[name].id, uploadedIds.get(name), `${name} changed after upload verification`);
    assert.equal(uploadedDraft.assets[name].size, bytes.get(name)!.length, `${name} uploaded size changed`);
  }
  await assertSignedTag(api, target);
  // Only a verified upload gets release notes and provenance. Keep it a draft.
  const proof = { tag: target.tag, commit: target.commit, tagObject: target.tagObject, runId, runAttempt,
    releaseId: draft.id, manifest: digest };
  const body = `${notes}\n<!-- declass-css-release ${JSON.stringify(proof)} -->\n`;
  const result = await api.json<GitHubRelease>(`/releases/${draft.id}`, { method: 'PATCH', body: {
    tag_name: target.tag, name: target.tag, body, draft: true,
  } });
  assert.equal(result?.body, body, 'Missing verified draft provenance');
  assert.equal(result.name, target.tag, 'Draft title changed during finalization');
  // GitHub can serialize a finalized draft under an untagged placeholder even
  // though the same draft already passed the exact signed-tag and asset checks.
  const placeholder = typeof result.tag_name === 'string'
    && result.tag_name.match(/^untagged-[0-9a-f]{20}$/)?.[0] === result.tag_name;
  const finalized = placeholder ? { ...result, tag_name: target.tag } : result;
  assert.deepEqual(assertReleaseDraft(finalized, target, draft.id), uploadedDraft, 'Draft assets changed during finalization');
  if (environment.GITHUB_STEP_SUMMARY) await appendFile(environment.GITHUB_STEP_SUMMARY,
    `Verified draft ${draft.id} for ${target.tag} at ${target.commit}. Review the attachments and all manual gates before human publication.\n`);
  return uploadedDraft;
}

if (basename(process.argv[1] ?? '') === 'draft-release.mts') {
  createDraft().catch(error => { console.error(error instanceof Error ? error.message : 'Release draft failed'); process.exitCode = 1; });
}
