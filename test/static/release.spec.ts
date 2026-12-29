import { expect, test as base } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  assertAssetChecksums, assertPublishedRelease,
  parseReleaseTag, resolveReleaseTag, type ReleaseTarget,
} from '../../tools/release-policy.mts';
import { verifyLatestStableRelease, type GitHubRead } from '../../tools/verify-release.mts';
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

function bindDigests(assets: { id: number; size: number; digest: string }[], bodies: Map<number, Uint8Array>) {
  for (const asset of assets) {
    const bytes = bodies.get(asset.id)!;
    asset.size = bytes.length;
    asset.digest = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
  }
}

const published = () => ({
  id: 42, immutable: true, tag_name: target.tag, target_commitish: target.commit, draft: false, prerelease: false,
  published_at: '2026-11-05T12:00:00Z',
  assets: [
    { id: 101, name: 'declass.css', size: 100, state: 'uploaded', digest: `sha256:${'0'.repeat(64)}` },
    { id: 102, name: 'declass.min.css', size: 80, state: 'uploaded', digest: `sha256:${'0'.repeat(64)}` },
    { id: 103, name: 'SHA256SUMS', size: 160, state: 'uploaded', digest: `sha256:${'0'.repeat(64)}` },
    { id: 104, name: 'LICENSE', size: Buffer.byteLength(license), state: 'uploaded', digest: `sha256:${'0'.repeat(64)}` },
  ],
});

test('published release validation returns only required typed asset data', () => {
  const release = published();
  const result = assertPublishedRelease(release, target, '42');
  expect(result).toMatchObject({ id: 42, tag: target.tag, commit: target.commit, prerelease: false });
  expect(Object.keys(result.assets)).toEqual(['declass.css', 'declass.min.css', 'LICENSE', 'SHA256SUMS']);
  expect(result.assets['declass.css']).toEqual({ id: 101, name: 'declass.css', size: 100, state: 'uploaded', digest: `sha256:${'0'.repeat(64)}` });
  const preview = { ...target, tag: 'v1.0.0-rc.1', prerelease: true };
  expect(() => assertPublishedRelease({ ...published(), tag_name: preview.tag, prerelease: true }, preview, 42)).not.toThrow();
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
    for (const mutation of [{ digest: undefined }, { digest: 'sha256:abc' }, { size: 0 }, { size: -1 }, { size: 0.5 }, { state: 'new' }, { id: 0 }, { id: 1.5 }]) {
      const incomplete = published();
      Object.assign(incomplete.assets[index]!, mutation);
      expect(() => assertPublishedRelease(incomplete, target), JSON.stringify(mutation)).toThrow();
    }
  }
  const extra = published();
  extra.assets.push({ id: 105, name: 'debug.zip', size: 20, state: 'uploaded', digest: `sha256:${'0'.repeat(64)}` });
  expect(() => assertPublishedRelease(extra, target)).toThrow(/Unexpected release attachment/);
  const repeatedId = published();
  repeatedId.assets[1]!.id = repeatedId.assets[0]!.id;
  expect(() => assertPublishedRelease(repeatedId, target)).toThrow(/unique/);
});

const cssFiles = () => new Map<string, Uint8Array>([
  // The immutable v1.0.0 fixture predates compact headers.
  ['declass.css', Buffer.from(`/*!\n${license}*/\n@layer base { body { color: black; } }\n`)],
  ['declass.min.css', Buffer.from(`/*!\n${license}*/\n@layer base{body{color:#000}}`)],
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
  bindDigests(metadata.assets, bodies);
  const calls: string[] = [];
  const fetcher: GitHubRead = async (url, accept) => {
    calls.push(url.href);
    expect(url.origin).toBe('https://api.github.com');
    expect(accept).toBe(url.pathname.includes('/releases/assets/') ? 'application/octet-stream' : 'application/vnd.github+json');
    if (url.href === latestURL) return Response.json(metadata);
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
  };
  return { files, checksums, metadata, proof, signed, run, jobState, bodies, calls, fetcher, environment };
}

const latestURL = 'https://api.github.com/repos/example/declass-css/releases/latest';

test('stable verification binds the selected release and exposes only verified bytes and manifest evidence', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const fetcher: GitHubRead = async (input, accept) => String(input) === latestURL
    ? Response.json(fixture.metadata) : fixture.fetcher(input, accept);
  const result = await verifyLatestStableRelease(fixture.environment, fetcher, gitRepo.cwd);
  expect(result).toMatchObject({
    tag: 'v1.0.0', commit: gitRepo.main, releaseId: '42',
    provenance: { runId: fixture.proof.runId, runAttempt: fixture.proof.runAttempt, manifest: fixture.proof.manifest },
  });
  expect(result.files).toEqual(new Map([...fixture.files].map(([name, bytes]) => [name, new Uint8Array(bytes)])));
  expect(Buffer.from(result.manifest).toString()).toBe(fixture.checksums);
  expect(fixture.calls.some(call => call.includes('/collaborators/'))).toBe(false);
});

test('missing or invalid GitHub Latest fails without trying another release', async ({ gitRepo }) => {
  const { environment, metadata } = publishedFixture(gitRepo);
  for (const change of [null, { draft: true }, { prerelease: true }, { tag_name: 'v1.0.0-rc.1' },
    { immutable: false }, { id: 0 }, { target_commitish: 'main' }, { published_at: null }]) {
    const calls: string[] = [];
    const read: GitHubRead = async url => {
      calls.push(url.href);
      return change ? Response.json({ ...metadata, ...change }) : new Response(null, { status: 404 });
    };
    await expect(verifyLatestStableRelease(environment, read, gitRepo.cwd)).rejects.toThrow();
    expect(calls).toEqual([latestURL]);
  }
});

test('stable verification rejects identity changes and enforces signature, provenance and asset integrity', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const designation = { ...fixture.metadata };
  const fetcher: GitHubRead = async (input, accept) => String(input) === latestURL
    ? Response.json(designation) : fixture.fetcher(input, accept);
  const verify = () => verifyLatestStableRelease(fixture.environment, fetcher, gitRepo.cwd);
  for (const [change, message] of [
    [{ id: 44 }, /Release ID/], [{ target_commitish: otherCommit }, /complete target SHA/],
    [{ draft: true }, /Draft/], [{ prerelease: true }, /prerelease state/], [{ body: '' }, /provenance marker/],
  ] as const) {
    Object.assign(fixture.metadata, designation, change);
    await expect(verify()).rejects.toThrow(message);
  }
  Object.assign(fixture.metadata, designation);
  designation.target_commitish = otherCommit;
  await expect(verify()).rejects.toThrow(/expected commit/);
  designation.target_commitish = gitRepo.main;
  fixture.signed.verification.verified = false;
  await expect(verify()).rejects.toThrow(/signature/);
  fixture.signed.verification.verified = true;
  fixture.run.conclusion = 'failure';
  await expect(verify()).rejects.toThrow(/must have succeeded/);
  fixture.run.conclusion = 'success';
  const css = new Uint8Array(fixture.bodies.get(101)!);
  css[0] = 33;
  fixture.bodies.set(101, css);
  bindDigests(fixture.metadata.assets, fixture.bodies);
  await expect(verify()).rejects.toThrow(/checksum does not match/);
});

test('documentation verification reads only the immutable published release and its fixed API asset IDs', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const result = await verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd);
  expect(result).toMatchObject({ tag: 'v1.0.0', commit: gitRepo.main, releaseId: '42', checksums: fixture.checksums });
  expect(fixture.calls).toHaveLength(10);
  expect(fixture.calls).toEqual([
    latestURL,
    'https://api.github.com/repos/example/declass-css/releases/tags/v1.0.0',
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
    await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow();
    expect(fixture.calls.some(call => call.includes('/releases/assets/'))).toBe(false);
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
    await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow();
    expect(fixture.calls.some(call => call.includes('/releases/assets/'))).toBe(false);
  }
});

for (const [label, suffix] of [
  ['bare workflow path', ''], ['tag suffix', '@v1.0.0'],
  ['full tag ref suffix', '@refs/tags/v1.0.0'], ['exact SHA suffix', '@commit'],
] as const) {
  test(`documentation accepts the official ${label} serialization`, async ({ gitRepo }) => {
    const fixture = publishedFixture(gitRepo);
    fixture.run.path = `.github/workflows/release.yml${suffix.replace('commit', gitRepo.main)}`;
    await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).resolves.toMatchObject({ releaseId: '42' });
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
    await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow();
    expect(fixture.calls.some(call => call.includes('/releases/assets/'))).toBe(false);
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
      await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow();
      expect(fixture.calls.some(call => call.includes('/releases/assets/'))).toBe(false);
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
  await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).resolves.toMatchObject({ releaseId: '42' });
  expect(fixture.calls.filter(call => call.includes('/jobs?')).map(call => new URL(call).searchParams.get('page'))).toEqual(['1', '2']);
});

test('documentation rejects unpublished or retargeted metadata before downloading assets', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  fixture.metadata.draft = true;
  await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow(/immutable published stable/);
  expect(fixture.calls).toHaveLength(1);
  fixture.calls.length = 0;
  fixture.metadata.draft = false;
  fixture.metadata.target_commitish = otherCommit;
  await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow(/expected commit/);
  expect(fixture.calls).toHaveLength(1);
});

test('documentation rejects asset tampering and API failures without a successful verification result', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  for (const asset of fixture.metadata.assets) {
    const original = asset.digest;
    asset.digest = `sha256:${'0'.repeat(64)}`;
    await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow(/GitHub digest mismatch/);
    asset.digest = original;
  }
  const tampered = new Uint8Array(fixture.bodies.get(101)!);
  tampered[0] = 33;
  fixture.bodies.set(101, tampered);
  await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow(/GitHub digest mismatch/);
  bindDigests(fixture.metadata.assets, fixture.bodies);
  await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow(/checksum does not match/);
  const failedAPI: GitHubRead = async () => new Response('Unavailable', { status: 503 });
  await expect(verifyLatestStableRelease(fixture.environment, failedAPI, gitRepo.cwd)).rejects.toThrow(/HTTP 503/);
});

test('documentation accepts historical v1.0.0 CSS and binds the standalone LICENSE to the tag', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  // Trusted controls may be newer than the tag; only the tag's license is authoritative here.
  writeFileSync(join(gitRepo.cwd, 'LICENSE'), 'Unreleased working-tree license\n');
  await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).resolves.toMatchObject({ releaseId: '42' });
  const changed = Buffer.from('Substituted attachment');
  fixture.files.set('LICENSE', changed);
  fixture.bodies.set(104, changed);
  fixture.bodies.set(103, Buffer.from(manifest(fixture.files)));
  bindDigests(fixture.metadata.assets, fixture.bodies);
  const digest = createHash('sha256').update(fixture.bodies.get(103)!).digest('hex');
  fixture.metadata.body = `<!-- declass-css-release ${JSON.stringify({ ...fixture.proof, manifest: digest })} -->`;
  fixture.jobState.jobs[1]!.name = `Draft ${fixture.proof.tagObject} / ${digest}`;
  await expect(verifyLatestStableRelease(fixture.environment, fixture.fetcher, gitRepo.cwd)).rejects.toThrow(/LICENSE must match/);
});

test('the notification must bind a successful same-repository release job to its exact publication', async ({ gitRepo }) => {
  const fixture = publishedFixture(gitRepo);
  const env = { ...fixture.environment, RELEASE_RUN_ID: '88' };
  const actor = { login: 'maintainer', type: 'User' };
  const run = {
    id: 88, run_attempt: 1, event: 'release', head_repository: { full_name: env.GITHUB_REPOSITORY },
    head_branch: 'v1.0.0', head_sha: gitRepo.main, path: '.github/workflows/docs.yml', actor, triggering_actor: actor,
  };
  const job = { name: `Stable notification v1.0.0 / 42 / ${gitRepo.main}`, status: 'completed', conclusion: 'success' };
  const read: GitHubRead = async (url, accept) => {
    if (url.pathname.endsWith('/actions/runs/88/attempts/1')) return Response.json(run);
    if (url.pathname.endsWith('/actions/runs/88/attempts/1/jobs')) return Response.json({ total_count: 1, jobs: [job] });
    return fixture.fetcher(url, accept);
  };
  const verify = () => verifyLatestStableRelease(env, read, gitRepo.cwd);
  await expect(verify()).resolves.toMatchObject({ releaseId: '42' });
  expect(fixture.calls.filter(url => url.includes('/releases/assets/'))).toHaveLength(4);
  for (const change of [{ event: 'push' }, { run_attempt: 2 }, { path: 'other.yml' }, { head_branch: 'v1.0.0-rc' },
    { head_repository: { full_name: 'other/repo' } }, { actor: { ...actor, type: 'Bot' } }, { head_sha: otherCommit }]) {
    const original = { ...run };
    Object.assign(run, change);
    await expect(verify()).rejects.toThrow();
    Object.assign(run, original);
  }
  const denied: GitHubRead = async (url, accept) => url.pathname.includes('/collaborators/')
    ? Response.json({ user: { type: 'User' }, permission: 'write' }) : read(url, accept);
  await expect(verifyLatestStableRelease(env, denied, gitRepo.cwd)).rejects.toThrow(/maintainer/);
  const incomplete: GitHubRead = async (url, accept) => url.pathname.endsWith('/attempts/1/jobs')
    ? Response.json({ total_count: 2, jobs: [job] }) : read(url, accept);
  await expect(verifyLatestStableRelease(env, incomplete, gitRepo.cwd)).rejects.toThrow(/notification evidence/);
  job.conclusion = 'failure';
  await expect(verify()).rejects.toThrow(/stable notification/);
  job.conclusion = 'success';
  job.name = job.name.replace(' / 42 / ', ' / 43 / ');
  await expect(verify()).rejects.toThrow(/identity changed/);
  env.RELEASE_RUN_ID = '../88';
  await expect(verify()).rejects.toThrow(/run ID/);
});

test('published files and replacement checksums must still match native CI evidence', async ({ gitRepo }) => {
  const { environment, fetcher, metadata, files, bodies, proof } = publishedFixture(gitRepo);
  const changed = Buffer.concat([files.get('declass.css')!, Buffer.from('body{}')]);
  files.set('declass.css', changed);
  bodies.set(101, changed);
  bodies.set(103, Buffer.from(manifest(files)));
  bindDigests(metadata.assets, bodies);
  await expect(verifyLatestStableRelease(environment, fetcher, gitRepo.cwd)).rejects.toThrow(/manifest differs/);
  metadata.body = metadata.body.replace(proof.manifest, createHash('sha256').update(bodies.get(103)!).digest('hex'));
  await expect(verifyLatestStableRelease(environment, fetcher, gitRepo.cwd)).rejects.toThrow(/release job/);
});
