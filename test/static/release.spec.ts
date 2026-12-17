import { expect, test as base } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  assertAssetChecksums, assertLicensedRelease, assertPublishedRelease, assertReleaseDraft,
  parseReleaseTag, resolveReleaseTag, selectHighestStableRelease, type ReleaseTarget,
} from '../../tools/release-policy.mts';
import { releasePreflight } from '../../tools/release-preflight.mts';
import { comparePublishedBuild, verifyLatestStableRelease, verifyPublishedRelease } from '../../tools/verify-release.mts';
import { githubAPI } from '../../tools/github-api.mts';
import { licenseBanner } from '../../tools/license-css.mts';
import { repository } from '../helpers/shell.js';

const license = readFileSync(join(repository, 'LICENSE'), 'utf8');

interface GitFixture {
  cwd: string;
  main: string;
  git: (...args: string[]) => string;
}

const otherCommit = 'f'.repeat(40);
const test = base.extend<{
  gitRepo: GitFixture;
  history: GitFixture & { first: string };
}>({
  // Keep the entire fixture history independent of the runner's shallow checkout.
  gitRepo: async ({}, use) => {
    const cwd = mkdtempSync(join(tmpdir(), 'declass release policy with spaces-'));
    const git = (...args: string[]) => {
      const result = spawnSync('git', args, { cwd, encoding: 'utf8', timeout: 15_000 });
      if (result.error) throw result.error;
      expect(result.status, result.stderr).toBe(0);
      return result.stdout.trim();
    };
    try {
      git('init', '--initial-branch=main');
      git('config', 'user.name', 'Release policy fixture');
      git('config', 'user.email', 'fixture@example.test');
      git('config', 'commit.gpgsign', 'false');
      git('config', 'tag.gpgsign', 'false');
      git('config', 'core.hooksPath', join(cwd, 'unused-fixture-hooks'));
      writeFileSync(join(cwd, 'LICENSE'), license);
      git('add', '--', 'LICENSE');
      git('commit', '-m', 'Release fixture root');
      const main = git('rev-parse', 'HEAD');
      git('update-ref', 'refs/remotes/origin/main', main);
      await use({ cwd, main, git });
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  },
  history: async ({ gitRepo: { cwd, git, main: first } }, use) => {
    writeFileSync(join(cwd, 'source.txt'), 'main revision\n');
    git('add', '--', 'source.txt');
    git('commit', '-m', 'Main fixture revision');
    const main = git('rev-parse', 'HEAD');
    git('update-ref', 'refs/remotes/origin/main', main);
    await use({ cwd, first, main, git });
  },
});

for (const tag of ['v0.0.0', 'v1.2.3', 'v100.20.3']) {
  test(`accepts stable release tag ${tag}`, () => {
    expect(parseReleaseTag(tag)).toEqual({ tag, prerelease: false });
  });
}

for (const tag of ['v1.0.0-rc.1', 'v0.2.0-alpha', 'v1.2.3-0', 'v1.2.3-01a', 'v1.2.3-preview-1.2']) {
  test(`accepts SemVer prerelease tag ${tag}`, () => {
    expect(parseReleaseTag(tag)).toEqual({ tag, prerelease: true });
  });
}

for (const [label, tag] of [
  ['missing v', '1.2.3'], ['capital V', 'V1.2.3'], ['missing patch', 'v1.2'],
  ['leading-zero major', 'v01.2.3'], ['leading-zero minor', 'v1.02.3'],
  ['leading-zero patch', 'v1.2.03'], ['numeric prerelease leading zero', 'v1.2.3-rc.01'],
  ['empty prerelease', 'v1.2.3-'], ['empty identifier', 'v1.2.3-rc..1'],
  ['build metadata', 'v1.2.3+build.1'], ['prerelease metadata', 'v1.2.3-rc.1+build'],
  ['leading space', ' v1.2.3'], ['trailing newline', 'v1.2.3\n'],
  ['non-ASCII identifier', 'v1.2.3-pré'], ['shell input', 'v1.2.3;touch pwned'],
] as const) {
  test(`rejects release tag with ${label}`, () => {
    expect(() => parseReleaseTag(tag)).toThrow();
  });
}

test('rejects lightweight tags and resolves annotated tags to immutable objects on main', ({ gitRepo }) => {
  const { cwd, main, git } = gitRepo;
  git('tag', 'v1.0.0', main);
  git('tag', '-a', 'v1.1.0-rc.1', main, '-m', 'Annotated fixture tag');
  expect(() => resolveReleaseTag('v1.0.0', { cwd, expectedCommit: main })).toThrow(/annotated/);
  const annotated = resolveReleaseTag('v1.1.0-rc.1', { cwd, expectedCommit: main });
  expect(annotated).toEqual({ tag: 'v1.1.0-rc.1', prerelease: true, commit: main, tagObject: git('rev-parse', 'refs/tags/v1.1.0-rc.1') });
  expect(annotated.tagObject).not.toBe(main);
});

test('missing tags fail without branch fallback or creating refs', ({ gitRepo }) => {
  const { cwd, git } = gitRepo;
  git('branch', 'v1.0.0');
  const refs = git('for-each-ref', '--format=%(refname) %(objectname)');
  expect(() => resolveReleaseTag('v1.0.0', { cwd })).toThrow();
  expect(git('for-each-ref', '--format=%(refname) %(objectname)')).toBe(refs);
});

test('tag targets must match a complete expected SHA and the requested main ref', ({ history }) => {
  const { cwd, first, main, git } = history;
  git('tag', '-a', 'v1.0.0', first, '-m', 'Ancestor');
  expect(() => resolveReleaseTag('v1.0.0', { cwd, expectedCommit: main })).toThrow(/expected commit/);
  for (const expectedCommit of [first.slice(0, 12), `${first}\n`, first.toUpperCase(), 'main']) {
    expect(() => resolveReleaseTag('v1.0.0', { cwd, expectedCommit })).toThrow(/complete lowercase/);
  }
  expect(() => resolveReleaseTag('v1.0.0', { cwd, mainRef: 'refs/remotes/origin/absent' })).toThrow();
  expect(resolveReleaseTag('v1.0.0', { cwd, mainRef: 'refs/heads/main' }).commit).toBe(first);
});

test('an unmerged branch cannot supply a release target', ({ history }) => {
  const { cwd, git } = history;
  git('checkout', '-b', 'unreviewed');
  writeFileSync(join(cwd, 'source.txt'), 'unmerged branch\n');
  git('commit', '-am', 'Unmerged fixture revision');
  git('tag', '-a', 'v1.0.0', '-m', 'Unmerged');
  expect(() => resolveReleaseTag('v1.0.0', { cwd })).toThrow();
});

test('an unrelated commit history and a non-commit tag are rejected', ({ history }) => {
  const { cwd, main, git } = history;
  git('tag', 'v1.0.0', `${main}^{tree}`);
  expect(() => resolveReleaseTag('v1.0.0', { cwd })).toThrow();
  git('checkout', '--orphan', 'unrelated');
  git('commit', '-m', 'Unrelated fixture root');
  git('tag', '-a', 'v2.0.0', '-m', 'Unrelated');
  expect(() => resolveReleaseTag('v2.0.0', { cwd })).toThrow();
});

const target: ReleaseTarget = { tag: 'v1.0.0', prerelease: false, commit: 'a'.repeat(40), tagObject: 'b'.repeat(40) };

const published = () => ({
  id: 42, immutable: true, tag_name: target.tag, target_commitish: target.commit, draft: false, prerelease: false,
  published_at: '2026-11-05T12:00:00Z',
  assets: [
    { id: 101, name: 'declass.css', size: 100, state: 'uploaded' },
    { id: 102, name: 'declass.min.css', size: 80, state: 'uploaded' },
    { id: 103, name: 'SHA256SUMS', size: 160, state: 'uploaded' },
    { id: 104, name: 'LICENSE', size: Buffer.byteLength(license), state: 'uploaded' },
  ],
});

test('published release validation returns only required typed asset data', () => {
  const release = published();
  const result = assertPublishedRelease(release, target, '42');
  expect(result).toMatchObject({ id: 42, tag: target.tag, commit: target.commit, prerelease: false });
  expect(Object.keys(result.assets)).toEqual(['declass.css', 'declass.min.css', 'LICENSE', 'SHA256SUMS']);
  expect(result.assets['declass.css']).toEqual({ id: 101, name: 'declass.css', size: 100, state: 'uploaded' });
  const preview = { ...target, tag: 'v1.0.0-rc.1', prerelease: true };
  expect(() => assertPublishedRelease({ ...published(), tag_name: preview.tag, prerelease: true }, preview, 42)).not.toThrow();
});

test('complete release drafts use the same strict target and uploaded-asset contract before publication', () => {
  const draft = { ...published(), draft: true, published_at: null };
  expect(assertReleaseDraft(draft, target, '42')).toEqual(assertPublishedRelease(published(), target, 42));
  for (const mutation of [
    { id: 43 }, { tag_name: 'v2.0.0' }, { target_commitish: 'c'.repeat(40) },
    { target_commitish: 'main' }, { prerelease: true }, { draft: false },
    { published_at: '2026-11-05T12:00:00Z' }, { published_at: undefined },
    { assets: draft.assets.slice(1) }, { assets: [...draft.assets, draft.assets[0]!] },
  ]) {
    expect(() => assertReleaseDraft({ ...draft, ...mutation }, target, 42), JSON.stringify(mutation)).toThrow();
  }
  const incomplete = { ...draft, assets: draft.assets.map(asset => ({ ...asset, state: 'new' })) };
  expect(() => assertReleaseDraft(incomplete, target, 42)).toThrow(/upload must be complete/);
});

test('draft, wrong identity, moved tags and incomplete publication metadata fail closed', () => {
  for (const mutation of [
    { draft: true }, { draft: undefined }, { immutable: false }, { immutable: undefined }, { published_at: null }, { published_at: 'not a date' },
    { tag_name: 'v2.0.0' }, { tag_name: 'untagged-d9364f9be0e8093857d6' }, { target_commitish: 'main' },
    { target_commitish: 'c'.repeat(40) }, { target_commitish: target.commit.slice(0, 12) },
    { prerelease: true }, { prerelease: undefined }, { id: 0 }, { id: '42' }, { assets: undefined },
  ]) {
    expect(() => assertPublishedRelease({ ...published(), ...mutation }, target), JSON.stringify(mutation)).toThrow();
  }
  expect(() => assertPublishedRelease(published(), target, 43)).toThrow(/ID/);
  for (const badId of ['042', '42\n', '4e1', '', Number.MAX_SAFE_INTEGER + 1]) {
    expect(() => assertPublishedRelease(published(), target, badId)).toThrow(/ID/);
  }
});

test('required assets must be uniquely named, fully uploaded, nonempty and independently identified', () => {
  for (const index of [0, 1, 2, 3]) {
    const absent = published();
    absent.assets.splice(index, 1);
    expect(() => assertPublishedRelease(absent, target)).toThrow(/exactly one/);
    const duplicate = published();
    duplicate.assets.push({ ...duplicate.assets[index]! });
    expect(() => assertPublishedRelease(duplicate, target)).toThrow(/exactly one/);
    for (const mutation of [{ size: 0 }, { size: -1 }, { size: 0.5 }, { state: 'new' }, { id: 0 }, { id: 1.5 }]) {
      const incomplete = published();
      Object.assign(incomplete.assets[index]!, mutation);
      expect(() => assertPublishedRelease(incomplete, target), JSON.stringify(mutation)).toThrow();
    }
  }
  const extra = published();
  extra.assets.push({ id: 105, name: 'debug.zip', size: 20, state: 'uploaded' });
  expect(() => assertPublishedRelease(extra, target)).toThrow(/Unexpected release attachment/);
  const repeatedId = published();
  repeatedId.assets[1]!.id = repeatedId.assets[0]!.id;
  expect(() => assertPublishedRelease(repeatedId, target)).toThrow(/unique/);
});

const cssFiles = () => new Map<string, Uint8Array>([
  ['declass.css', Buffer.from(`${licenseBanner(license)}@layer base { body { color: black; } }\n`)],
  ['declass.min.css', Buffer.from(`${licenseBanner(license)}@layer base{body{color:#000}}`)],
  ['LICENSE', Buffer.from(license)],
]);
const manifest = (files: ReadonlyMap<string, Uint8Array>) => [...files]
  .map(([name, bytes]) => `${createHash('sha256').update(bytes).digest('hex')}  ${name}\n`).join('');

test('checksums verify both CSS byte streams and LICENSE with either manifest line ending', () => {
  const files = cssFiles();
  const text = manifest(files);
  expect(() => assertAssetChecksums(text, files)).not.toThrow();
  expect(() => assertAssetChecksums(text.replaceAll('\n', '\r\n'), files)).not.toThrow();
  expect(() => assertAssetChecksums(text.trimEnd().split('\n').reverse().join('\n'), files)).not.toThrow();
});

test('tampering, missing CSS and malformed or duplicate checksum rows are rejected', () => {
  const files = cssFiles();
  const text = manifest(files);
  const tampered = cssFiles();
  tampered.set('declass.css', Buffer.from('body { color: red; }'));
  expect(() => assertAssetChecksums(text, tampered)).toThrow(/does not match/);
  const missing = cssFiles();
  missing.delete('declass.min.css');
  expect(() => assertAssetChecksums(text, missing)).toThrow();
  for (const invalid of [
    text.split('\n')[0]!, `${text}${text.split('\n')[0]}\n`,
    `${text.split('\n')[0]}\n${text.split('\n')[0]}\n`,
    text.replace(/[^\n]+\n$/, `${text.split('\n')[0]}\n`),
    text.replace('declass.css', '../declass.css'), text.replace('declass.css', 'other.css'),
    text.replace(/^[0-9a-f]/, 'g'), text.slice(1), `${text}\n`,
  ]) {
    expect(() => assertAssetChecksums(invalid, files)).toThrow();
  }
});

test('matching checksums cannot authorize empty, importing or invalid-UTF8 stylesheets', () => {
  for (const bytes of [Buffer.alloc(0), Buffer.from('@IMPORT "external.css";'), Buffer.from([0xff])]) {
    const files = cssFiles();
    files.set('declass.min.css', bytes);
    expect(() => assertAssetChecksums(manifest(files), files)).toThrow();
  }
});

test('release license validation rejects missing, changed and incomplete standalone notices', () => {
  expect(() => assertLicensedRelease(cssFiles(), license)).not.toThrow();
  for (const name of ['LICENSE', 'declass.css', 'declass.min.css']) {
    const missing = cssFiles();
    missing.delete(name);
    expect(() => assertLicensedRelease(missing, license)).toThrow();
    const altered = cssFiles();
    altered.set(name, Buffer.from(name === 'LICENSE' ? license.replace('Kai Korla', 'Changed attribution') : '/*! MIT */\nbody{}'));
    expect(() => assertLicensedRelease(altered, license)).toThrow();
  }
});

function publishedFixture(gitRepo: GitFixture) {
  gitRepo.git('tag', '-a', 'v1.0.0', gitRepo.main, '-m', 'Annotated tag with simulated signature verification');
  const tagObject = gitRepo.git('rev-parse', 'refs/tags/v1.0.0');
  const files = cssFiles();
  const checksums = manifest(files);
  const proof = {
    tag: 'v1.0.0', commit: gitRepo.main, tagObject,
    runId: 123, runAttempt: 2, releaseId: 42, manifest: createHash('sha256').update(checksums).digest('hex'),
  };
  const metadata = { ...published(), body: `<!-- declass-css-release ${JSON.stringify(proof)} -->` };
  metadata.target_commitish = gitRepo.main;
  const run = {
    id: 123, run_attempt: 2, event: 'push', head_branch: proof.tag, head_sha: proof.commit,
    path: '.github/workflows/release.yml', display_title: `Release v1.0.0 at ${gitRepo.main}`,
    status: 'completed', conclusion: 'success',
  };
  const jobState = { jobs: [
    { id: 1, name: 'Extended CI / Required automated validation', status: 'completed', conclusion: 'success' },
    { id: 2, name: `Draft ${tagObject} / ${proof.manifest}`, status: 'completed', conclusion: 'success' },
    { id: 3, name: 'Verify signed release tag', status: 'completed', conclusion: 'success' },
    { id: 4, name: 'Extended CI / Static and distribution / macos-26', status: 'completed', conclusion: 'success' },
    { id: 5, name: 'Extended CI / Functional Playwright WebKit platform / macos-26', status: 'completed', conclusion: 'success' },
  ] };
  const signed = { tag: proof.tag, sha: tagObject, object: { type: 'commit', sha: proof.commit },
    verification: { verified: true, reason: 'valid', signature: 'fixture' } };
  const bodies = new Map<number, Uint8Array>([
    [101, files.get('declass.css')!], [102, files.get('declass.min.css')!],
    [103, Buffer.from(checksums)],
    [104, files.get('LICENSE')!],
  ]);
  for (const asset of metadata.assets) asset.size = bodies.get(asset.id)!.length;
  const calls: { url: string; method: string }[] = [];
  const fetcher: typeof fetch = async (input, options) => {
    const url = new URL(String(input));
    const method = options?.method ?? 'GET';
    calls.push({ url: url.href, method });
    expect(method).toBe('GET');
    expect(url.origin).toBe('https://api.github.com');
    expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer fixture-only-token');
    if (url.pathname.endsWith('/collaborators/maintainer/permission')) return Response.json({ user: { type: 'User' }, permission: 'admin' });
    if (url.pathname.endsWith('/git/ref/tags/v1.0.0')) return Response.json({ object: { type: 'tag', sha: tagObject } });
    if (url.pathname.endsWith(`/git/tags/${tagObject}`)) return Response.json(signed);
    if (url.pathname === '/repos/example/declass-css/releases/tags/v1.0.0') return Response.json(metadata);
    if (url.pathname === '/repos/example/declass-css/actions/runs/123/attempts/2') return Response.json(run);
    if (url.pathname === '/repos/example/declass-css/actions/runs/123/attempts/2/jobs') {
      expect(url.searchParams.get('per_page')).toBe('100');
      const page = Number(url.searchParams.get('page'));
      expect(page).toBeGreaterThan(0);
      return Response.json({ total_count: jobState.jobs.length, jobs: jobState.jobs.slice((page - 1) * 100, page * 100) });
    }
    const asset = /^\/repos\/example\/declass-css\/releases\/assets\/([0-9]+)$/.exec(url.pathname);
    expect(asset, `Unexpected API request ${url.pathname}`).not.toBeNull();
    const bytes = bodies.get(Number(asset![1]));
    expect(bytes).toBeDefined();
    return new Response(new Uint8Array(bytes!));
  };
  const environment = {
    GH_TOKEN: 'fixture-only-token', GITHUB_REPOSITORY: 'example/declass-css',
    RELEASE_TAG: 'v1.0.0', GITHUB_SHA: gitRepo.main, RELEASE_ID: '42',
    GITHUB_EVENT_NAME: 'release', GITHUB_REF: 'refs/tags/v1.0.0', GITHUB_ACTOR: 'maintainer',
  };
  return { files, checksums, metadata, proof, signed, run, jobState, bodies, calls, fetcher, environment };
}

function inventoryRelease(id: number, tag: string) {
  return { ...published(), id, tag_name: tag };
}

test('stable selection uses exact numeric SemVer precedence independent of dates and inventory order', async () => {
  const old = { ...inventoryRelease(1, 'v1.9.0'), published_at: '2026-12-01T00:00:00Z' };
  const latest = { ...inventoryRelease(2, 'v1.10.0'), published_at: '2026-11-01T00:00:00Z' };
  for (const releases of [[old, latest], [latest, old]]) {
    await expect(selectHighestStableRelease(releases)).resolves.toMatchObject({ id: 2, tag: 'v1.10.0' });
  }
  const tags = ['v1.100.100', 'v2.0.9007199254740992', 'v2.0.9007199254740993'];
  await expect(selectHighestStableRelease(tags.map((tag, index) => inventoryRelease(index + 1, tag))))
    .resolves.toMatchObject({ tag: tags[2] });
});

test('stable selection excludes draft placeholders, draft stable tags and published prereleases', async () => {
  const excluded = [
    { id: 1, draft: true, tag_name: 'untagged-fixture' },
    { ...inventoryRelease(2, 'v9.0.0'), draft: true, published_at: null },
    { ...inventoryRelease(3, 'v10.0.0-rc.1'), prerelease: true },
  ];
  await expect(selectHighestStableRelease([...excluded, inventoryRelease(4, 'v1.0.0')]))
    .resolves.toMatchObject({ tag: 'v1.0.0' });
  for (const releases of [[], excluded]) {
    await expect(selectHighestStableRelease(releases)).rejects.toThrow(/No published stable release/);
  }
});

test('stable selection rejects malformed and ambiguous inventory before choosing a release', async () => {
  const valid = inventoryRelease(1, 'v1.0.0');
  for (const invalid of [
    null, { ...valid, id: '2' }, { ...valid, id: 2, draft: 'false' },
    { ...valid, id: 2, published_at: null }, { ...valid, id: 2, target_commitish: null },
    inventoryRelease(2, 'v2.00.0'), inventoryRelease(2, 'v2.0.0-rc.1'),
    { ...inventoryRelease(2, 'v2.0.0'), prerelease: true },
    inventoryRelease(1, 'v2.0.0'), inventoryRelease(2, 'v1.0.0'),
  ]) {
    await expect(selectHighestStableRelease([valid, invalid])).rejects.toThrow();
  }
});

const releaseInventoryURL = 'https://api.github.com/repos/example/declass-css/releases?per_page=100&page=';
const inventoryEnvironment = { GH_TOKEN: 'fixture-only-token', GITHUB_REPOSITORY: 'example/declass-css' };

test('stable selection follows all release pages through the repository endpoint', async () => {
  const calls: string[] = [];
  const fetcher: typeof fetch = async input => {
    const url = String(input);
    calls.push(url);
    if (url === `${releaseInventoryURL}1`) {
      return Response.json([inventoryRelease(1, 'v1.9.0')], { headers: {
        link: '<https://api.github.com/repositories/123/releases?page=2&per_page=100>; rel="next", '
          + '<https://api.github.com/repositories/123/releases?per_page=100&page=2>; rel="last"',
      } });
    }
    expect(url).toBe(`${releaseInventoryURL}2`);
    return Response.json([inventoryRelease(2, 'v1.10.0')], { headers: { link: `<${releaseInventoryURL}1>; rel="prev"` } });
  };
  await expect(selectHighestStableRelease(githubAPI(inventoryEnvironment, fetcher).releases()))
    .resolves.toMatchObject({ tag: 'v1.10.0' });
  expect(calls).toEqual([`${releaseInventoryURL}1`, `${releaseInventoryURL}2`]);
});

test('stable selection fails closed on incomplete or invalid release pagination', async () => {
  const first = [inventoryRelease(1, 'v1.9.0')];
  for (const link of [
    `<${releaseInventoryURL}1>; rel="next"`, `<${releaseInventoryURL}3>; rel="next"`,
    `<${releaseInventoryURL}2>; rel="last"`, `<${releaseInventoryURL}2>; rel="next", <${releaseInventoryURL}2>; rel="next"`,
    '<https://other.example/releases?per_page=100&page=2>; rel="next"', 'malformed',
  ]) {
    const fetcher: typeof fetch = async () => Response.json(first, { headers: { link } });
    await expect(selectHighestStableRelease(githubAPI(inventoryEnvironment, fetcher).releases())).rejects.toThrow(/pagination|inventory/);
  }
  for (const second of [new Response(null, { status: 503 }), Response.json([]), Response.json(first), Response.json({ releases: [] })]) {
    const fetcher: typeof fetch = async input => String(input) === `${releaseInventoryURL}1`
      ? Response.json(first, { headers: { link: `<${releaseInventoryURL}2>; rel="next"` } }) : second;
    await expect(selectHighestStableRelease(githubAPI(inventoryEnvironment, fetcher).releases())).rejects.toThrow();
  }
});

test('stable verification binds the selected release and exposes only verified bytes and manifest evidence', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const automated = { ...fixture.environment, GITHUB_ACTOR: 'github-actions[bot]', RELEASE_TAG: 'v9.9.9', RELEASE_ID: '99', GITHUB_SHA: otherCommit };
  const fetcher: typeof fetch = async (input, options) => String(input) === `${releaseInventoryURL}1`
    ? Response.json([inventoryRelease(41, 'v0.9.0'), fixture.metadata]) : fixture.fetcher(input, options);
  const result = await verifyLatestStableRelease(automated, fetcher, gitRepo.cwd);
  expect(result).toMatchObject({
    tag: 'v1.0.0', commit: gitRepo.main, releaseId: '42',
    provenance: { runId: fixture.proof.runId, runAttempt: fixture.proof.runAttempt, manifest: fixture.proof.manifest },
  });
  expect(result.files).toEqual(new Map([...fixture.files].map(([name, bytes]) => [name, new Uint8Array(bytes)])));
  expect(Buffer.from(result.manifest).toString()).toBe(fixture.checksums);
  expect(fixture.calls.some(call => call.url.includes('/collaborators/'))).toBe(false);
  await expect(verifyPublishedRelease({ ...fixture.environment, GITHUB_ACTOR: automated.GITHUB_ACTOR }, fixture.fetcher, gitRepo.cwd))
    .rejects.toThrow(/human maintainer/);
});

test('failed verification of the highest release never retries an older release', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  gitRepo.git('tag', '-a', 'v1.10.0', gitRepo.main, '-m', 'Higher release with incomplete verification');
  const higher = { ...fixture.metadata, tag_name: 'v1.10.0', id: 43 };
  const calls: string[] = [];
  const fetcher: typeof fetch = async (input, options) => {
    const url = String(input);
    calls.push(url);
    if (url === `${releaseInventoryURL}1`) return Response.json([fixture.metadata, higher]);
    if (url.endsWith('/releases/tags/v1.10.0')) return Response.json({ ...higher, immutable: false });
    return fixture.fetcher(input, options);
  };
  await expect(verifyLatestStableRelease(fixture.environment, fetcher, gitRepo.cwd)).rejects.toThrow(/v1\.10\.0.*immutable/);
  expect(calls).toEqual([`${releaseInventoryURL}1`, 'https://api.github.com/repos/example/declass-css/releases/tags/v1.10.0']);
});

test('stable verification rejects identity changes and enforces signature, provenance and asset integrity', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const inventory = { ...fixture.metadata };
  const fetcher: typeof fetch = async (input, options) => String(input) === `${releaseInventoryURL}1`
    ? Response.json([inventory]) : fixture.fetcher(input, options);
  const verify = () => verifyLatestStableRelease(fixture.environment, fetcher, gitRepo.cwd);
  for (const [change, message] of [
    [{ id: 44 }, /Release ID/], [{ target_commitish: otherCommit }, /complete target SHA/],
    [{ draft: true }, /Draft/], [{ prerelease: true }, /prerelease state/], [{ body: '' }, /provenance marker/],
  ] as const) {
    Object.assign(fixture.metadata, inventory, change);
    await expect(verify()).rejects.toThrow(message);
  }
  Object.assign(fixture.metadata, inventory);
  inventory.target_commitish = otherCommit;
  await expect(verify()).rejects.toThrow(/expected commit/);
  inventory.target_commitish = gitRepo.main;
  fixture.signed.verification.verified = false;
  await expect(verify()).rejects.toThrow(/signature/);
  fixture.signed.verification.verified = true;
  fixture.run.conclusion = 'failure';
  await expect(verify()).rejects.toThrow(/must have succeeded/);
  fixture.run.conclusion = 'success';
  const css = new Uint8Array(fixture.bodies.get(101)!);
  css[0] = 33;
  fixture.bodies.set(101, css);
  await expect(verify()).rejects.toThrow(/checksum does not match/);
});

test('documentation verification reads only the immutable published release and its fixed API asset IDs', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const result = await verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd);
  expect(result).toMatchObject({ tag: 'v1.0.0', commit: gitRepo.main, releaseId: '42', checksums: fixture.checksums });
  expect(Buffer.from(result.checksumsBase64, 'base64').toString()).toBe(fixture.checksums);
  expect(fixture.calls).toHaveLength(10);
  expect(fixture.calls.map(call => call.url)).toEqual([
    'https://api.github.com/repos/example/declass-css/releases/tags/v1.0.0',
    'https://api.github.com/repos/example/declass-css/collaborators/maintainer/permission',
    'https://api.github.com/repos/example/declass-css/git/ref/tags/v1.0.0',
    `https://api.github.com/repos/example/declass-css/git/tags/${fixture.proof.tagObject}`,
    'https://api.github.com/repos/example/declass-css/actions/runs/123/attempts/2',
    'https://api.github.com/repos/example/declass-css/actions/runs/123/attempts/2/jobs?per_page=100&page=1',
    'https://api.github.com/repos/example/declass-css/releases/assets/101',
    'https://api.github.com/repos/example/declass-css/releases/assets/102',
    'https://api.github.com/repos/example/declass-css/releases/assets/104',
    'https://api.github.com/repos/example/declass-css/releases/assets/103',
  ]);
});

test('documentation rejects absent, repeated or mismatched workflow proof before downloading assets', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const validBody = fixture.metadata.body;
  const invalidBodies = [
    '', `${validBody}\n${validBody}`, '<!-- declass-css-release not-json -->',
    ...[
      { tag: 'v2.0.0' }, { commit: otherCommit }, { tagObject: otherCommit },
      { releaseId: 43 }, { manifest: 'wrong' }, { runId: 0 }, { runAttempt: 0 },
    ].map(mutation => `<!-- declass-css-release ${JSON.stringify({ ...fixture.proof, ...mutation })} -->`),
  ];
  for (const body of invalidBodies) {
    fixture.metadata.body = body;
    fixture.calls.length = 0;
    await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow();
    expect(fixture.calls.some(call => call.url.includes('/releases/assets/'))).toBe(false);
  }
});

test('documentation requires a completed successful tag push for the exact draft attempt', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const validRun = { ...fixture.run };
  for (const mutation of [
    { event: 'workflow_dispatch' }, { status: 'in_progress' }, { conclusion: 'failure' },
    { conclusion: 'cancelled' }, { head_branch: 'unreviewed' }, { head_sha: 'c'.repeat(40) },
    { run_attempt: 1 }, { path: '.github/workflows/unreviewed.yml' },
    { display_title: `Release v2.0.0 at ${gitRepo.main}` },
  ]) {
    Object.assign(fixture.run, validRun, mutation);
    fixture.calls.length = 0;
    await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow();
    expect(fixture.calls.some(call => call.url.includes('/releases/assets/'))).toBe(false);
  }
});

for (const [label, suffix] of [
  ['bare workflow path', ''], ['tag suffix', '@v1.0.0'],
  ['full tag ref suffix', '@refs/tags/v1.0.0'], ['exact SHA suffix', '@commit'],
] as const) {
  test(`documentation accepts the official ${label} serialization`, async ({ gitRepo }) => {
    const fixture = publishedFixture(gitRepo);
    fixture.run.path = `.github/workflows/release.yml${suffix.replace('commit', gitRepo.main)}`;
    await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).resolves.toMatchObject({ releaseId: '42' });
  });
}

for (const [label, path] of [
  ['another branch', '.github/workflows/release.yml@develop'],
  ['another control SHA', `.github/workflows/release.yml@${'c'.repeat(40)}`],
  ['another workflow', '.github/workflows/unreviewed.yml@main'],
] as const) {
  test(`documentation rejects workflow path serialization for ${label} before downloading assets`, async ({ gitRepo }) => {
    const fixture = publishedFixture(gitRepo);
    fixture.run.path = path;
    await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow();
    expect(fixture.calls.some(call => call.url.includes('/releases/assets/'))).toBe(false);
  });
}

test('documentation requires successful signature, aggregate, macOS 26 and exact draft jobs', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const required = fixture.jobState.jobs;
  for (const job of required) {
    const others = required.filter(item => item !== job);
    for (const jobs of [others, [...required, { ...job, id: 6 }],
      [...others, { ...job, name: job.name.endsWith('macos-26') ? job.name.replace('macos-26', 'macos-15') : 'Draft other' }],
      ...['failure', 'skipped', 'cancelled'].map(conclusion => [...others, { ...job, conclusion }])]) {
      fixture.jobState.jobs = jobs;
      fixture.calls.length = 0;
      await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow();
      expect(fixture.calls.some(call => call.url.includes('/releases/assets/'))).toBe(false);
    }
  }
});

test('documentation finds draft evidence on paginated job listings', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const required = fixture.jobState.jobs;
  fixture.jobState.jobs = [
    ...Array.from({ length: 100 }, (_, index) => ({ id: index + 10, name: `Other job ${index}`, status: 'completed', conclusion: 'success' })),
    ...required,
  ];
  await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).resolves.toMatchObject({ releaseId: '42' });
  expect(fixture.calls.filter(call => call.url.includes('/jobs?')).map(call => new URL(call.url).searchParams.get('page'))).toEqual(['1', '2']);
});

test('documentation rejects unpublished or retargeted metadata before downloading assets', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  fixture.metadata.draft = true;
  await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow(/Draft/);
  expect(fixture.calls).toHaveLength(1);
  fixture.calls.length = 0;
  fixture.metadata.draft = false;
  fixture.metadata.target_commitish = otherCommit;
  await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow(/complete target SHA/);
  expect(fixture.calls).toHaveLength(1);
});

test('documentation rejects asset tampering and API failures without a successful verification result', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const tampered = new Uint8Array(fixture.bodies.get(101)!);
  tampered[0] = 33;
  fixture.bodies.set(101, tampered);
  await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow(/checksum does not match/);
  const failedAPI: typeof fetch = async () => new Response('Unavailable', { status: 503 });
  await expect(verifyPublishedRelease(fixture.environment, failedAPI, gitRepo.cwd)).rejects.toThrow(/HTTP 503/);
});

test('documentation validates license delivery against the tagged source even with matching published checksums', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  // Trusted controls may be newer than the tag; only the tag's license is authoritative here.
  writeFileSync(join(gitRepo.cwd, 'LICENSE'), 'Unreleased working-tree license\n');
  await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).resolves.toMatchObject({ releaseId: '42' });
  for (const [name, id] of [['LICENSE', 104], ['declass.css', 101], ['declass.min.css', 102]] as const) {
    const original = fixture.files.get(name)!;
    const changed = Buffer.from(name === 'LICENSE' ? license.replace('Kai Korla', 'Changed attribution') : '/*! MIT */\nbody{}');
    fixture.files.set(name, changed);
    fixture.bodies.set(id, changed);
    fixture.bodies.set(103, Buffer.from(manifest(fixture.files)));
    for (const asset of fixture.metadata.assets) asset.size = fixture.bodies.get(asset.id)!.length;
    const digest = createHash('sha256').update(fixture.bodies.get(103)!).digest('hex');
    fixture.metadata.body = `<!-- declass-css-release ${JSON.stringify({ ...fixture.proof, manifest: digest })} -->`;
    fixture.jobState.jobs[1]!.name = `Draft ${fixture.proof.tagObject} / ${digest}`;
    await expect(verifyPublishedRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow(/LICENSE|license/i);
    fixture.files.set(name, original);
    fixture.bodies.set(id, original);
  }
});

test('documentation rebuilds must match the published checksums and canonical manifest transport', async ({ gitRepo }) => {
  const files = cssFiles();
  for (const [name, bytes] of files) writeFileSync(join(gitRepo.cwd, name), bytes);
  const encoded = Buffer.from(manifest(files)).toString('base64');
  const environment = { PUBLISHED_CHECKSUMS_B64: encoded, RELEASE_BUILD_DIR: gitRepo.cwd };
  await expect(comparePublishedBuild(environment)).resolves.toBeUndefined();
  writeFileSync(join(gitRepo.cwd, 'declass.min.css'), 'body{color:red}');
  await expect(comparePublishedBuild(environment)).rejects.toThrow(/checksum does not match/);
  await expect(comparePublishedBuild({ ...environment, PUBLISHED_CHECKSUMS_B64: `${encoded}\n` })).rejects.toThrow(/canonical base64/);
});

test('preflight emits pinned controls only for the signed tag push on the exact commit', async ({ gitRepo }) => {
  const { environment, fetcher, proof, signed } = publishedFixture(gitRepo);
  const output = join(gitRepo.cwd, 'outputs');
  const push = { ...environment, GITHUB_EVENT_NAME: 'push', PUSH_AFTER: proof.tagObject, GITHUB_OUTPUT: output };
  await releasePreflight(push, fetcher, gitRepo.cwd);
  const fields = readFileSync(output, 'utf8');
  expect(fields).toBe(`tag=v1.0.0\ncommit=${proof.commit}\ntag_object=${proof.tagObject}\ncontrol=${gitRepo.main}\n`);
  for (const change of [{ GITHUB_REF: 'refs/heads/main' }, { GITHUB_SHA: otherCommit },
    { PUSH_AFTER: otherCommit }, { GITHUB_EVENT_NAME: 'workflow_dispatch' }]) {
    await expect(releasePreflight({ ...push, ...change }, fetcher, gitRepo.cwd)).rejects.toThrow();
  }
  signed.verification.verified = false;
  await expect(releasePreflight(push, fetcher, gitRepo.cwd)).rejects.toThrow(/signature/);
  expect(readFileSync(output, 'utf8')).toBe(fields);
});

test('Pages recovery derives the commit from a published tag and enforces the same checks as publication', async ({ gitRepo }) => {
  const { environment, fetcher, signed, metadata } = publishedFixture(gitRepo);
  const manual = { ...environment, GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF: 'refs/heads/main',
    GITHUB_SHA: otherCommit, RELEASE_ID: '' };
  await expect(verifyPublishedRelease(manual, fetcher, gitRepo.cwd)).resolves.toMatchObject({ commit: gitRepo.main });
  for (const event of [{ ...manual, GITHUB_REF: 'refs/heads/other' }, { ...environment, RELEASE_ID: '' },
    { ...environment, RELEASE_ID: '99' }, { ...environment, GITHUB_SHA: otherCommit },
    { ...environment, GITHUB_REF: 'refs/tags/v2.0.0' }, { ...environment, GITHUB_EVENT_NAME: 'push' }]) {
    await expect(verifyPublishedRelease(event, fetcher, gitRepo.cwd)).rejects.toThrow();
  }
  for (const event of [environment, manual]) {
    metadata.immutable = false;
    await expect(verifyPublishedRelease(event, fetcher, gitRepo.cwd)).rejects.toThrow(/immutable/);
    metadata.immutable = true;
    signed.verification.verified = false;
    await expect(verifyPublishedRelease(event, fetcher, gitRepo.cwd)).rejects.toThrow(/signature/);
    signed.verification.verified = true;
  }
});

test('published files and replacement checksums must still match native CI evidence', async ({ gitRepo }) => {
  const { environment, fetcher, metadata, files, bodies, proof } = publishedFixture(gitRepo);
  const changed = Buffer.concat([files.get('declass.css')!, Buffer.from('body{}')]);
  files.set('declass.css', changed);
  bodies.set(101, changed);
  bodies.set(103, Buffer.from(manifest(files)));
  for (const asset of metadata.assets) asset.size = bodies.get(asset.id)!.length;
  await expect(verifyPublishedRelease(environment, fetcher, gitRepo.cwd)).rejects.toThrow(/manifest differs/);
  metadata.body = metadata.body.replace(proof.manifest, createHash('sha256').update(bodies.get(103)!).digest('hex'));
  await expect(verifyPublishedRelease(environment, fetcher, gitRepo.cwd)).rejects.toThrow(/release job/);
});
