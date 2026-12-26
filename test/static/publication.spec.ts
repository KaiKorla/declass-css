import { expect, test as base } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDraft } from '../../tools/draft-release.mts';
import { licenseBanner } from '../../tools/release-policy.mts';
import { repository } from '../helpers/shell.js';

const tag = 'v1.2.3';
const placeholderTag = 'untagged-d9364f9be0e8093857d6';
const commit = 'a'.repeat(40);
const tagObject = 'b'.repeat(40);
const names = ['declass.css', 'declass.min.css', 'LICENSE', 'SHA256SUMS'] as const;
const license = readFileSync(join(repository, 'LICENSE'), 'utf8');
type AssetName = typeof names[number];
interface UploadedAsset {
  id: number;
  name: AssetName;
  size: number;
  state: string;
  digest: string;
}
interface RequestRecord {
  method: string;
  url: URL;
  body: unknown;
}
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

function candidate() {
  const directory = mkdtempSync(join(tmpdir(), 'declass publication fixture-'));
  const css = new Map([
    ['declass.css', Buffer.from(`${licenseBanner(license)}@layer base { body { color: black; } }\n`)],
    ['declass.min.css', Buffer.from(`${licenseBanner(license)}@layer base{body{color:#000}}`)],
    ['LICENSE', Buffer.from(license)],
  ]);
  for (const [name, bytes] of css) writeFileSync(join(directory, name), bytes);
  writeFileSync(join(directory, 'SHA256SUMS'), [...css].map(([name, bytes]) => `${sha256(bytes)}  ${name}\n`).join(''));
  const environment: NodeJS.ProcessEnv = {
    GH_TOKEN: 'fixture-only-token', GITHUB_REPOSITORY: 'example/declass-css',
    GITHUB_EVENT_NAME: 'push', GITHUB_REF: `refs/tags/${tag}`,
    GITHUB_ACTOR: 'maintainer', GITHUB_TRIGGERING_ACTOR: 'rerun-maintainer',
    GITHUB_RUN_ID: '123', GITHUB_RUN_ATTEMPT: '2', GITHUB_SHA: commit,
    RELEASE_TAG: tag, EXPECTED_COMMIT: commit, RELEASE_TAG_OBJECT: tagObject,
    MANIFEST_SHA256: sha256(readFileSync(join(directory, 'SHA256SUMS'))),
    TAG_VALIDATION_ATTEMPT: '2', RELEASE_CHECKS_RESULT: 'success', VALIDATED_COMMIT: commit,
    CI_VALIDATION_URL: 'https://github.com/example/declass-css/actions/runs/123/attempts/2',
    RELEASE_CANDIDATE_DIR: directory,
  };
  const calls: RequestRecord[] = [];
  const uploads = new Map<AssetName, { metadata: UploadedAsset; bytes: Uint8Array }>();
  const state = {
    remoteTagObject: tagObject, moveTagAfterUploads: false,
    existingRelease: undefined as Record<string, unknown> | undefined,
    permissions: new Map([
      ['maintainer', { permission: 'admin', role_name: 'admin', user: { type: 'User' } }],
      ['rerun-maintainer', { permission: 'write', role_name: 'maintain', user: { type: 'User' } }],
    ]),
    signed: { sha: tagObject, tag, object: { type: 'commit', sha: commit },
      verification: { verified: true, reason: 'valid', signature: 'fixture' } },
    failUpload: undefined as AssetName | undefined,
    wrongDigest: undefined as AssetName | undefined,
    tamperDownload: undefined as AssetName | undefined,
    omitDraftAsset: undefined as AssetName | undefined,
    uploadURL: 'https://uploads.github.com/repos/example/declass-css/releases/42/assets{?name,label}',
    postedBody: undefined as string | undefined,
    draftOverride: {} as Record<string, unknown>,
    finalizedOverride: {} as Record<string, unknown>,
  };
  const release = (draft: boolean) => ({
    id: 42, name: `INCOMPLETE — DO NOT PUBLISH ${tag}`, tag_name: tag, target_commitish: commit, draft, prerelease: false,
    published_at: draft ? null : '2026-11-05T12:00:00Z',
    upload_url: state.uploadURL,
    body: state.postedBody,
    assets: [...uploads.values()].map(asset => asset.metadata),
  });
  const fetcher: typeof fetch = async (input, options) => {
    const url = new URL(String(input));
    const method = options?.method ?? 'GET';
    const body: unknown = typeof options?.body === 'string' ? JSON.parse(options.body) : options?.body;
    calls.push({ method, url, body });
    expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer fixture-only-token');
    expect(['https://api.github.com', 'https://uploads.github.com']).toContain(url.origin);
    if (url.origin === 'https://uploads.github.com') {
      expect(method).toBe('POST');
      expect(url.pathname).toBe('/repos/example/declass-css/releases/42/assets');
      const name = url.searchParams.get('name') as AssetName;
      expect(names).toContain(name);
      if (state.failUpload === name) return new Response('Upload failed', { status: 503 });
      if (!(body instanceof Uint8Array)) throw new Error('Upload fixture expected bytes');
      const bytes = new Uint8Array(body);
      const metadata: UploadedAsset = {
        id: 101 + names.indexOf(name), name, state: 'uploaded', size: bytes.length,
        digest: `sha256:${state.wrongDigest === name ? '0'.repeat(64) : sha256(bytes)}`,
      };
      uploads.set(name, { metadata, bytes });
      return Response.json(metadata);
    }
    const prefix = '/repos/example/declass-css';
    const path = url.pathname.slice(prefix.length);
    expect(url.pathname.startsWith(`${prefix}/`)).toBe(true);
    if (method === 'GET' && path.startsWith('/collaborators/')) {
      const actor = /^\/collaborators\/([^/]+)\/permission$/.exec(path)?.[1];
      expect(actor).toBeDefined();
      return Response.json(state.permissions.get(actor!) ?? { permission: 'read', role_name: 'read', user: { type: 'User' } });
    }
    if (method === 'GET' && path === `/git/tags/${tagObject}`) return Response.json(state.signed);
    if (method === 'GET' && path === `/git/ref/tags/${tag}`) {
      return Response.json({ object: { type: 'tag', sha: state.moveTagAfterUploads && uploads.size === names.length ? 'c'.repeat(40) : state.remoteTagObject } });
    }
    if (method === 'GET' && path === '/releases') {
      return Response.json(state.existingRelease ? [{ ...release(true), ...state.existingRelease }] : []);
    }
    if (method === 'POST' && path === '/releases') {
      expect(body).toMatchObject({ tag_name: tag, target_commitish: commit, draft: true, prerelease: false,
        name: `INCOMPLETE — DO NOT PUBLISH ${tag}` });
      const posted = body as { body: string };
      expect(posted.body).toContain(`**INCOMPLETE — DO NOT PUBLISH ${tag}**`);
      expect(posted.body).not.toContain('declass-css-release');
      state.postedBody = posted.body;
      return Response.json(release(true));
    }
    if (method === 'GET' && path.startsWith('/releases/assets/')) {
      const id = Number(path.split('/').at(-1));
      const asset = [...uploads.values()].find(upload => upload.metadata.id === id);
      expect(asset).toBeDefined();
      const bytes = new Uint8Array(asset!.bytes);
      if (state.tamperDownload === asset!.metadata.name) bytes[0] = bytes[0]! ^ 1;
      return new Response(bytes);
    }
    if (method === 'GET' && path === '/releases/42') {
      const draft = release(true);
      draft.assets = draft.assets.filter(asset => asset.name !== state.omitDraftAsset);
      return Response.json({ ...draft, ...state.draftOverride });
    }
    if (method === 'PATCH' && path === '/releases/42') {
      expect(body).toEqual({ draft: true, tag_name: tag, name: tag, body: expect.any(String) });
      state.postedBody = (body as { body: string }).body;
      return Response.json({ ...release(true), name: tag, ...state.finalizedOverride });
    }
    throw new Error(`Unexpected fixture request: ${method} ${url.href}`);
  };
  return { directory, environment, calls, uploads, state, fetcher };
}

const test = base.extend<{ publication: ReturnType<typeof candidate> }>({
  publication: async ({}, use) => {
    const fixture = candidate();
    try { await use(fixture); } finally { rmSync(fixture.directory, { recursive: true, force: true }); }
  },
});

function draftUpdates(calls: RequestRecord[]) {
  return calls.filter(call => call.method === 'PATCH');
}
function assertNoWrites(calls: RequestRecord[]) {
  expect(calls.filter(call => call.method !== 'GET')).toEqual([]);
}

test('all four uploads are verified before adding notes and provenance without publishing', async ({ publication }) => {
  const { calls, environment, fetcher } = publication;
  const result = await createDraft(environment, fetcher);
  expect(result).toMatchObject({ id: 42, tag, commit, prerelease: false });
  const markers = [...publication.state.postedBody!.matchAll(/<!-- declass-css-release (.*?) -->/g)];
  expect(markers).toHaveLength(1);
  expect(JSON.parse(markers[0]![1]!)).toEqual({ tag, commit, tagObject, runId: 123, runAttempt: 2, releaseId: 42, manifest: environment.MANIFEST_SHA256 });
  expect(draftUpdates(calls)).toHaveLength(1);
  expect(publication.state.postedBody).toContain(environment.CI_VALIDATION_URL);
  for (const name of names) expect(publication.state.postedBody).toContain(`| ${name} |`);
  for (const call of calls.filter(call => call.method !== 'GET' && call.url.origin === 'https://api.github.com')) {
    expect(call.body).toMatchObject({ draft: true });
  }
  const notesIndex = calls.findIndex(call => call.method === 'PATCH');
  const draftIndex = calls.findIndex(call => call.method === 'POST' && call.url.pathname.endsWith('/releases'));
  const completeDraftIndex = calls.findIndex(call => call.method === 'GET' && call.url.pathname.endsWith('/releases/42'));
  expect(draftIndex).toBeGreaterThan(-1);
  expect(completeDraftIndex).toBeGreaterThan(draftIndex);
  expect(notesIndex).toBeGreaterThan(completeDraftIndex);
  for (const name of names) {
    const uploadIndex = calls.findIndex(call => call.url.origin === 'https://uploads.github.com' && call.url.searchParams.get('name') === name);
    const assetId = result.assets[name].id;
    const verificationIndex = calls.findIndex(call => call.method === 'GET' && call.url.pathname.endsWith(`/releases/assets/${assetId}`));
    expect(uploadIndex).toBeGreaterThan(draftIndex);
    expect(verificationIndex).toBeGreaterThan(uploadIndex);
    expect(completeDraftIndex).toBeGreaterThan(verificationIndex);
  }
  expect(calls.filter(call => call.url.pathname.includes('/collaborators/')).map(call => call.url.pathname)).toEqual([
    '/repos/example/declass-css/collaborators/maintainer/permission',
    '/repos/example/declass-css/collaborators/rerun-maintainer/permission',
  ]);
});

for (const [label, mutation] of [
  ['incomplete target SHA', { EXPECTED_COMMIT: 'a'.repeat(12) }],
  ['incomplete control SHA', { GITHUB_SHA: 'd'.repeat(12) }],
  ['wrong validated commit', { VALIDATED_COMMIT: 'c'.repeat(40) }],
  ['failed checks', { RELEASE_CHECKS_RESULT: 'failure' }],
  ['skipped checks', { RELEASE_CHECKS_RESULT: 'skipped' }],
  ['another tag validation attempt', { TAG_VALIDATION_ATTEMPT: '1' }],
  ['another CI attempt', { CI_VALIDATION_URL: 'https://github.com/example/declass-css/actions/runs/123/attempts/1' }],
  ['cancelled checks', { RELEASE_CHECKS_RESULT: 'cancelled' }],
  ['absent checks', { RELEASE_CHECKS_RESULT: undefined }],
  ['wrong event', { GITHUB_EVENT_NAME: 'workflow_dispatch' }],
  ['wrong ref', { GITHUB_REF: 'refs/tags/v2.0.0' }],
  ['wrong event commit', { GITHUB_SHA: 'f'.repeat(40) }],
  ['missing CI manifest', { MANIFEST_SHA256: undefined }],
  ['unverified manifest', { MANIFEST_SHA256: '0'.repeat(64) }],
] as const) {
  test(`draft fails without API writes for ${label}`, async ({ publication }) => {
    Object.assign(publication.environment, mutation);
    await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow();
    assertNoWrites(publication.calls);
  });
}

test('both tag push and rerun actors must remain human maintainers', async ({ publication }) => {
  publication.state.permissions.get('rerun-maintainer')!.user.type = 'Bot';
  await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow(/human repository/);
  assertNoWrites(publication.calls);
  publication.state.permissions.get('rerun-maintainer')!.user.type = 'User';
  publication.state.permissions.set('maintainer', { permission: 'write', role_name: 'write', user: { type: 'User' } });
  await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow(/human repository/);
  assertNoWrites(publication.calls);
});

test('candidate tampering, an existing release and an already-moved tag fail before draft creation', async ({ publication }) => {
  const css = join(publication.directory, 'declass.css');
  const reviewed = readFileSync(css);
  writeFileSync(css, 'body { color: red; }');
  await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow(/checksum does not match/);
  assertNoWrites(publication.calls);
  writeFileSync(css, reviewed);
  publication.state.existingRelease = {};
  await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow(/already exists/);
  assertNoWrites(publication.calls);
  publication.state.existingRelease = undefined;
  publication.state.remoteTagObject = 'c'.repeat(40);
  await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow(/tag changed/);
  assertNoWrites(publication.calls);
});

for (const name of ['declass.min.css', 'LICENSE'] as const) {
  for (const failure of ['upload failure', 'wrong uploaded digest', 'tampered downloaded bytes', 'tag moved after upload', 'incomplete draft'] as const) {
    test(`${name}: ${failure} leaves the release unpublished`, async ({ publication }) => {
      if (failure === 'upload failure') publication.state.failUpload = name;
      if (failure === 'wrong uploaded digest') publication.state.wrongDigest = name;
      if (failure === 'tampered downloaded bytes') publication.state.tamperDownload = name;
      if (failure === 'tag moved after upload') publication.state.moveTagAfterUploads = true;
      if (failure === 'incomplete draft') publication.state.omitDraftAsset = name;
      await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow();
      expect(publication.calls.some(call => call.url.origin === 'https://uploads.github.com' && call.url.searchParams.get('name') === name)).toBe(true);
      expect(draftUpdates(publication.calls)).toEqual([]);
      expect(publication.state.postedBody).toContain('INCOMPLETE — DO NOT PUBLISH');
      expect(publication.state.postedBody).not.toContain('declass-css-release');
    });
  }
}

test('a missing LICENSE attachment fails before any publication write', async ({ publication }) => {
  rmSync(join(publication.directory, 'LICENSE'));
  await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow();
  assertNoWrites(publication.calls);
});

for (const name of ['LICENSE', 'declass.css', 'declass.min.css']) {
  test(`a rehashed candidate with changed ${name} license delivery fails before any publication write`, async ({ publication }) => {
    writeFileSync(join(publication.directory, name), name === 'LICENSE' ? license.replace('Kai Korla', 'Changed attribution') : '/*! MIT */\nbody{}');
    const files = new Map(names.filter(file => file !== 'SHA256SUMS').map(file => [file, readFileSync(join(publication.directory, file))]));
    writeFileSync(join(publication.directory, 'SHA256SUMS'), [...files].map(([file, bytes]) => `${sha256(bytes)}  ${file}\n`).join(''));
    publication.environment.MANIFEST_SHA256 = sha256(readFileSync(join(publication.directory, 'SHA256SUMS')));
    await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow();
    assertNoWrites(publication.calls);
  });
}

for (const mutation of [
  { id: 43 }, { tag_name: 'v2.0.0' }, { tag_name: placeholderTag }, { target_commitish: 'c'.repeat(40) },
  { prerelease: true }, { draft: false }, { published_at: '2026-11-05T12:00:00Z' },
  { body: 'Changed notes after review' },
]) {
  test(`draft identity changed to ${JSON.stringify(mutation)} is never published`, async ({ publication }) => {
    publication.state.draftOverride = mutation;
    await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow();
    expect(draftUpdates(publication.calls)).toEqual([]);
  });
}

test('GitHub can return a placeholder for the same verified draft after finalization', async ({ publication }) => {
  publication.state.finalizedOverride = { tag_name: placeholderTag };
  const draft = await createDraft(publication.environment, publication.fetcher);
  expect(draft).toMatchObject({ id: 42, tag, commit });
  expect(Object.keys(draft.assets)).toEqual([...names]);
  expect(draftUpdates(publication.calls)).toHaveLength(1);
});

for (const mutation of [
  { id: 43 }, { name: 'v2.0.0' }, { target_commitish: 'c'.repeat(40) }, { prerelease: true },
  { draft: false }, { published_at: '2026-11-05T12:00:00Z' }, { assets: [] }, { body: 'Changed release notes' },
  { tag_name: 'untagged-invalid' }, { tag_name: 'v2.0.0' },
]) {
  test(`finalization rejects a response changed to ${JSON.stringify(mutation)}`, async ({ publication }) => {
    publication.state.finalizedOverride = { tag_name: placeholderTag, ...mutation };
    await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow();
    expect(draftUpdates(publication.calls)).toHaveLength(1);
  });
}

for (const name of [tag, `INCOMPLETE — DO NOT PUBLISH ${tag}`]) {
  test(`an existing placeholder draft titled "${name}" blocks another draft`, async ({ publication }) => {
    publication.state.existingRelease = { tag_name: placeholderTag, name };
    await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow(/already exists/);
    assertNoWrites(publication.calls);
  });
}

test('unsigned, invalid, renamed, nested or retargeted tag objects cannot create drafts', async ({ publication }) => {
  const { environment, state, calls, fetcher } = publication;
  const signed = { ...state.signed };
  for (const mutation of [
    { verification: undefined }, { verification: { ...signed.verification, verified: false } },
    { verification: { ...signed.verification, reason: 'unknown_key' } },
    { verification: { ...signed.verification, signature: null } },
    { tag: 'v2.0.0' }, { sha: commit }, { object: { type: 'tag', sha: commit } },
    { object: { type: 'commit', sha: 'f'.repeat(40) } },
  ]) {
    Object.assign(state.signed, signed, mutation);
    await expect(createDraft(environment, fetcher)).rejects.toThrow();
    assertNoWrites(calls);
  }
});

test('a draft upload endpoint for another release cannot receive reviewed assets', async ({ publication }) => {
  publication.state.uploadURL = 'https://uploads.github.com/repos/example/declass-css/releases/999/assets{?name,label}';
  await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow();
  expect(publication.calls.filter(call => call.url.origin === 'https://uploads.github.com')).toEqual([]);
  expect(draftUpdates(publication.calls)).toEqual([]);
});

test('a self-consistent substitute distribution still fails the independent CI digest', async ({ publication }) => {
  const css = join(publication.directory, 'declass.css');
  const bytes = readFileSync(css);
  writeFileSync(css, Buffer.concat([bytes, Buffer.from('body{}')]));
  const manifest = join(publication.directory, 'SHA256SUMS');
  writeFileSync(manifest, readFileSync(manifest, 'utf8').replace(sha256(bytes), sha256(readFileSync(css))));
  await expect(createDraft(publication.environment, publication.fetcher)).rejects.toThrow(/cross-platform/);
  assertNoWrites(publication.calls);
});
