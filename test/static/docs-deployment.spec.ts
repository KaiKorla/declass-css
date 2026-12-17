import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { siteDigest } from '../../docs/production.mts';
import {
  assertCurrentDocumentation, assertCurrentRelease, assertDeploymentFloor, assertProductionRun,
  assertWorkflowRevision, authorizeDocumentationRequest, hasWebsiteInputs, verifyArtifact,
  verifyDeploymentHistory, verifyPublishedSite,
} from '../../tools/docs-deployment.mts';
import { githubAPI } from '../../tools/github-api.mts';

const repo = 'example/declass-css';
const workflow = '.github/workflows/docs.yml';
const sha = 'a'.repeat(40);
const manifestSha = 'b'.repeat(64);
const mainEnv = {
  GITHUB_REPOSITORY: repo, GH_TOKEN: 'fixture-only', GITHUB_EVENT_NAME: 'workflow_dispatch',
  GITHUB_REF: 'refs/heads/main', GITHUB_RUN_ATTEMPT: '1', GITHUB_RUN_ID: '88',
  GITHUB_SHA: sha,
  GITHUB_WORKFLOW_REF: `${repo}/${workflow}@refs/heads/main`, GITHUB_ACTOR: 'maintainer',
  GITHUB_TRIGGERING_ACTOR: 'maintainer',
};
const event = {
  repository: { full_name: repo, default_branch: 'main' }, sender: { type: 'User', login: 'maintainer' },
};
const maintainer = { permission: 'admin', user: { type: 'User' } };
const fixtures = (responses: Record<string, unknown>, repository = repo) => githubAPI({ ...mainEnv, GITHUB_REPOSITORY: repository }, async input => {
  const url = new URL(String(input));
  const key = url.pathname.slice(`/repos/${repository}`.length) + url.search;
  assertFixture(key, responses);
  return Response.json(responses[key]);
});
function assertFixture(key: string, responses: Record<string, unknown>) {
  expect(Object.hasOwn(responses, key), `Unexpected GitHub request ${key}`).toBe(true);
}

test('production pushes classify the complete Git diff and only admit website inputs', async ({}, testInfo) => {
  const cwd = testInfo.outputPath('repo');
  await mkdir(cwd, { recursive: true });
  const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  git('init', '--initial-branch=main');
  git('config', 'user.name', 'Docs fixture');
  git('config', 'user.email', 'docs@example.test');
  git('config', 'commit.gpgsign', 'false');
  git('commit', '--allow-empty', '-m', 'Fixture root');
  const before = git('rev-parse', 'HEAD');
  await writeFile(join(cwd, 'framework.css'), 'body{}');
  git('add', '--', 'framework.css');
  git('commit', '-m', 'CSS only');
  const css = git('rev-parse', 'HEAD');
  await mkdir(join(cwd, 'docs/content'), { recursive: true });
  await writeFile(join(cwd, 'docs/content/_index.md'), 'Docs change');
  git('add', '--', 'docs');
  git('commit', '-m', 'Docs change');
  const after = git('rev-parse', 'HEAD');
  git('update-ref', 'refs/remotes/origin/main', after);
  const check = (commit: string, forced = false) => authorizeDocumentationRequest(
    { ...mainEnv, GITHUB_EVENT_NAME: 'push', GITHUB_SHA: commit },
    { ...event, before, after: commit, ref: 'refs/heads/main', created: false, deleted: false, forced },
    fixtures({}), cwd,
  );
  await expect(check(css)).resolves.toBe(false);
  await expect(check(after)).resolves.toBe(true);
  await expect(check(after, true)).rejects.toThrow(/fast-forward/);
  expect(hasWebsiteInputs(['docs/static/assets/unreleased.css', 'docs/prepare.mts', 'src/semantic.css', workflow])).toBe(false);
  expect(hasWebsiteInputs(['docs/templates/page.html'])).toBe(true);
  expect(() => assertCurrentDocumentation(before, css, cwd)).not.toThrow();
  expect(() => assertCurrentDocumentation(css, after, cwd)).toThrow(/controls changed/);
  await mkdir(join(cwd, '.github/workflows'), { recursive: true });
  await writeFile(join(cwd, workflow), 'original');
  git('add', '--', workflow);
  git('commit', '-m', 'First workflow fixture');
  const original = git('rev-parse', 'HEAD');
  await writeFile(join(cwd, workflow), 'changed');
  git('commit', '-am', 'Revised workflow fixture');
  expect(() => assertWorkflowRevision({ ...mainEnv, GITHUB_WORKFLOW_SHA: original }, git('rev-parse', 'HEAD'), cwd))
    .toThrow(/definition changed/);
});

test('manual recovery requires main, a fresh run, a maintainer and no tag override', async () => {
  const api = fixtures({ '/collaborators/maintainer/permission': maintainer });
  await expect(authorizeDocumentationRequest(mainEnv, event, api, '.')).resolves.toBe(true);
  await expect(authorizeDocumentationRequest(mainEnv, { ...event, inputs: { tag: 'v1.0.0' } }, api, '.')).rejects.toThrow(/override/);
  await expect(authorizeDocumentationRequest(mainEnv, event,
    fixtures({ '/collaborators/maintainer/permission': { ...maintainer, permission: 'write' } }), '.')).rejects.toThrow(/maintainers/);
  for (const change of [{ GITHUB_RUN_ATTEMPT: '2' }, { GITHUB_REF: 'refs/tags/v1.0.0' }, { GITHUB_EVENT_NAME: 'pull_request' }]) {
    expect(() => assertProductionRun({ ...mainEnv, ...change }, event)).toThrow();
  }
});

test('stable relay requires the automation actor and verified native release evidence', async () => {
  const env = { ...mainEnv, GITHUB_ACTOR: 'github-actions[bot]', GITHUB_TRIGGERING_ACTOR: 'github-actions[bot]' };
  const dispatch = { ...event, sender: { type: 'Bot', login: env.GITHUB_ACTOR }, inputs: { release_run_id: '13' } };
  const user = { type: 'User', login: 'maintainer' };
  const attempt = '/actions/runs/13/attempts/1';
  const evidence = {
    [attempt]: { id: 13, run_attempt: 1, event: 'release', head_repository: event.repository,
      head_branch: 'v1.10.0', head_sha: sha, path: workflow, actor: user, triggering_actor: user },
    '/collaborators/maintainer/permission': maintainer,
    '/releases/tags/v1.10.0': { id: 42, tag_name: 'v1.10.0', target_commitish: sha, draft: false, prerelease: false, immutable: true },
    [`${attempt}/jobs?per_page=100`]: { total_count: 1, jobs: [
      { name: `Stable notification v1.10.0 / 42 / ${sha}`, status: 'completed', conclusion: 'success' },
    ] },
  };
  await expect(authorizeDocumentationRequest(env, dispatch, fixtures(evidence), '.')).resolves.toBe(true);
  await expect(authorizeDocumentationRequest(mainEnv, { ...dispatch, sender: event.sender }, fixtures({}), '.'))
    .rejects.toThrow(/release relay/);
  await expect(authorizeDocumentationRequest(env, dispatch, fixtures({ ...evidence, [attempt]: { ...evidence[attempt], event: 'push' } }), '.'))
    .rejects.toThrow();
  await expect(authorizeDocumentationRequest(env, dispatch, fixtures({ ...evidence,
    '/releases/tags/v1.10.0': { ...evidence['/releases/tags/v1.10.0'], prerelease: true } }), '.')).rejects.toThrow(/immutable published stable/);
  await expect(authorizeDocumentationRequest(env, dispatch, fixtures({ ...evidence,
    [`${attempt}/jobs?per_page=100`]: { total_count: 0, jobs: [] } }), '.')).rejects.toThrow(/notification/);
});

test('final release comparison and downgrade floor require exact stable identities', () => {
  const release = {
    tag: 'v1.10.0', releaseId: '42', commit: sha, tagObject: 'c'.repeat(40),
    provenance: { tag: 'v1.10.0', commit: sha, tagObject: 'c'.repeat(40), manifest: manifestSha, runId: 13, runAttempt: 1 },
  };
  const provenance = {
    cssTag: release.tag, releaseId: release.releaseId, releaseCommit: release.commit, tagObject: release.tagObject,
    manifestSha256: manifestSha, releaseRunId: 13, releaseRunAttempt: 1,
  };
  expect(() => assertCurrentRelease(provenance, release)).not.toThrow();
  for (const change of [{ cssTag: 'v1.9.0' }, { manifestSha256: 'e'.repeat(64) }, { releaseRunAttempt: 2 }]) {
    expect(() => assertCurrentRelease({ ...provenance, ...change }, release)).toThrow(/stable release changed/);
  }
  expect(() => assertDeploymentFloor(release, 'v1.9.0/41')).not.toThrow();
  expect(() => assertDeploymentFloor(release, 'v1.10.0/41')).toThrow(/downgrade/);
  expect(() => assertDeploymentFloor(release, 'v1.11.0/43')).toThrow(/downgrade/);
});

test('native history permits the unattended cutover push and blocks ambiguous history or downgrades', async () => {
  const env = { ...mainEnv, DOCS_DEPLOYMENT_BASELINE: 'v1.0.0/1' };
  const selected = { tag: 'v1.10.0', releaseId: '42' };
  const list = '/deployments?environment=documentation-production&per_page=3';
  const oldStatus = '/deployments/2/statuses?per_page=1';
  const records = {
    [list]: [{ id: 3, environment: 'documentation-production', sha }, { id: 2, environment: 'documentation-production', sha }],
    '/deployments/3/statuses?per_page=1': [{ state: 'in_progress', log_url: `https://github.com/${repo}/actions/runs/88/job/9` }],
    [oldStatus]: [{ state: 'success', log_url: `https://github.com/${repo}/actions/runs/85/job/7` }],
    '/actions/jobs/7': { id: 7, run_id: 85, run_attempt: 1, status: 'completed', head_sha: sha, conclusion: 'success',
      name: 'Deploy stable v1.9.0 / 41 / artifact 11' },
    '/actions/runs/85/attempts/1': { id: 85, run_attempt: 1, head_sha: sha, head_branch: 'main', path: workflow, event: 'push',
      head_repository: event.repository },
  };
  await expect(verifyDeploymentHistory(fixtures(records), env, selected)).resolves.toBeUndefined();
  await expect(verifyDeploymentHistory(fixtures({ ...records, [list]: [...records[list], { id: 1 }] }),
    env, selected)).resolves.toBeUndefined();
  await expect(verifyDeploymentHistory(fixtures(records), env, { tag: 'v1.8.0', releaseId: '40' })).rejects.toThrow(/downgrade/);
  await expect(verifyDeploymentHistory(fixtures({ ...records, [oldStatus]: [{ ...records[oldStatus][0], state: 'failure' }] }), env, selected))
    .rejects.toThrow(/reconciliation/);
  const initial = fixtures({ ...records, [list]: records[list].slice(0, 1) });
  const cutover = { ...env, GITHUB_EVENT_NAME: 'push', DOCS_BOOTSTRAP_COMMIT: sha, DOCS_COMMIT: sha };
  await expect(verifyDeploymentHistory(initial, cutover, selected)).resolves.toBeUndefined();
  await expect(verifyDeploymentHistory(initial, cutover, { tag: 'v0.9.0', releaseId: '4' })).rejects.toThrow(/downgrade/);
  await expect(verifyDeploymentHistory(fixtures({ ...records, [oldStatus]: [{ ...records[oldStatus][0], state: 'failure' }] }),
    cutover, selected)).rejects.toThrow(/reconciliation/);
  for (const change of [
    { DOCS_BOOTSTRAP_COMMIT: undefined },
    { DOCS_BOOTSTRAP_COMMIT: '88' },
    { DOCS_BOOTSTRAP_COMMIT: 'b'.repeat(40) },
    { DOCS_COMMIT: 'b'.repeat(40) },
    { GITHUB_EVENT_NAME: 'workflow_dispatch' },
  ]) {
    await expect(verifyDeploymentHistory(initial, { ...cutover, ...change }, selected)).rejects.toThrow(/cutover push/);
  }
  await expect(verifyDeploymentHistory(fixtures({ ...records, [list]: [] }), cutover, selected))
    .rejects.toThrow(/native production deployment history/);
});

const recoveryRepository = 'KaiKorla/declass-css';
const recoveryCommit = 'b86364d68cce652810789aad78903c9074751152';
const recoveryList = '/deployments?environment=documentation-production&per_page=3';
const recoveryStatus = '/deployments/8640566656/statuses?per_page=1';
const recoveryJob = '/actions/jobs/154531065524';
const recoveryRun = '/actions/runs/50117315520/attempts/1';
const recoveryEnvironment = { ...mainEnv, GITHUB_REPOSITORY: recoveryRepository, GITHUB_EVENT_NAME: 'push',
  DOCS_BOOTSTRAP_COMMIT: sha, DOCS_COMMIT: sha, DOCS_DEPLOYMENT_BASELINE: 'v1.0.0/485305451' };
const recoveryRelease = { tag: 'v1.0.0', releaseId: '485305451' };
const recoveryEvidence = {
  [recoveryList]: [
    { id: 3, environment: 'documentation-production', sha },
    { id: 8640566656, environment: 'documentation-production', sha: recoveryCommit, ref: 'main' },
  ],
  '/deployments/3/statuses?per_page=1': [
    { state: 'in_progress', log_url: `https://github.com/${recoveryRepository}/actions/runs/88/job/9` },
  ],
  [recoveryStatus]: [{ id: 25132289370, state: 'failure', log_url: `https://github.com/${recoveryRepository}/actions/runs/50117315520/job/154531065524` }],
  [recoveryJob]: {
    id: 154531065524, run_id: 50117315520, run_attempt: 1, status: 'completed', head_sha: recoveryCommit, conclusion: 'failure',
    name: 'Deploy stable v1.0.0 / 485305451 / artifact 17145107314',
    steps: [
      { number: 6, name: 'Revalidate deployment inputs before upload', status: 'completed', conclusion: 'failure' },
      { number: 7, name: 'Upload only the prebuilt static site', status: 'completed', conclusion: 'skipped' },
      { number: 8, name: 'Verify the deployed site and CSS before reporting success', status: 'completed', conclusion: 'skipped' },
    ],
  },
  [recoveryRun]: {
    id: 50117315520, run_attempt: 1, head_sha: recoveryCommit, head_branch: 'main', path: workflow, event: 'push',
    status: 'completed', conclusion: 'failure', head_repository: { full_name: recoveryRepository },
  },
};

test('cutover recovery requires a fresh designated push and preserves the stable release floor', async () => {
  const api = fixtures(recoveryEvidence, recoveryRepository);
  await expect(verifyDeploymentHistory(api, recoveryEnvironment, recoveryRelease)).resolves.toBeUndefined();
  for (const change of [
    { DOCS_BOOTSTRAP_COMMIT: undefined },
    { DOCS_BOOTSTRAP_COMMIT: recoveryCommit },
    { DOCS_COMMIT: recoveryCommit },
    { GITHUB_EVENT_NAME: 'workflow_dispatch' },
    { GITHUB_RUN_ATTEMPT: '2' },
  ]) {
    await expect(verifyDeploymentHistory(api, { ...recoveryEnvironment, ...change }, recoveryRelease)).rejects.toThrow(/cutover push/);
  }
  await expect(verifyDeploymentHistory(api, recoveryEnvironment, { ...recoveryRelease, releaseId: '1' })).rejects.toThrow(/downgrade/);
});

test('cutover recovery rejects missing, additional or substituted deployment records', async () => {
  const [active, failed] = recoveryEvidence[recoveryList];
  const [status] = recoveryEvidence[recoveryStatus];
  for (const records of [
    { [recoveryList]: [active] },
    { [recoveryList]: [active, failed, { id: 1 }] },
    { [recoveryList]: [active, { ...failed, sha }] },
    { [recoveryStatus]: [{ ...status, id: 1 }] },
    { [recoveryStatus]: [{ ...status, log_url: status!.log_url.replace('/job/154531065524', '/job/1') }] },
  ]) {
    const api = fixtures({ ...recoveryEvidence, ...records }, recoveryRepository);
    await expect(verifyDeploymentHistory(api, recoveryEnvironment, recoveryRelease)).rejects.toThrow(/retained T10.6|reconciliation/);
  }
});

test('cutover recovery rejects untrusted or ambiguous native workflow and upload evidence', async () => {
  const job = recoveryEvidence[recoveryJob];
  const run = recoveryEvidence[recoveryRun];
  const [freshness, upload, live] = job.steps;
  for (const records of [
    { [recoveryRun]: { ...run, event: 'workflow_dispatch' } },
    { [recoveryRun]: { ...run, head_repository: event.repository } },
    { [recoveryJob]: { ...job, run_attempt: 2 } },
    { [recoveryJob]: { ...job, steps: [freshness, live] } },
    { [recoveryJob]: { ...job, steps: [freshness, upload, live, upload] } },
    { [recoveryJob]: { ...job, steps: [{ ...freshness, conclusion: 'success' }, upload, live] } },
    { [recoveryJob]: { ...job, steps: [freshness, { ...upload, conclusion: 'failure' }, live] } },
    { [recoveryJob]: { ...job, steps: [freshness, upload, { ...live, conclusion: 'success' }] } },
  ]) {
    const api = fixtures({ ...recoveryEvidence, ...records }, recoveryRepository);
    await expect(verifyDeploymentHistory(api, recoveryEnvironment, recoveryRelease)).rejects.toThrow(/evidence/);
  }
});

test('deployment rejects evidence tampering and site contamination before upload', async ({}, testInfo) => {
  const directory = testInfo.outputPath('artifact');
  const site = join(directory, 'site');
  await mkdir(join(site, 'assets'), { recursive: true });
  const hash = (value: string) => createHash('sha256').update(value).digest('hex');
  const baseURL = new URL('https://docs.example.test/');
  const contents = '<link rel="canonical" href="https://docs.example.test/"><main><h1>Docs</h1></main>';
  const assets = ['declass.css', 'declass.min.css', 'LICENSE'];
  const manifest = assets.map(name => `${hash(name)}  ${name}\n`).join('');
  await writeFile(join(site, 'index.html'), contents);
  for (const name of assets) await writeFile(join(site, 'assets', name), name);
  const evidence = JSON.stringify({ docsCommit: sha, baseURL: baseURL.href, manifestSha256: hash(manifest),
    siteSha256: await siteDigest(site) });
  await writeFile(join(directory, 'provenance.json'), evidence);
  await writeFile(join(directory, 'SHA256SUMS'), manifest);
  const check = (value: string) => verifyArtifact(directory, { provenanceSha256: value, docsCommit: sha, baseURL });
  await expect(check(hash(evidence))).resolves.toMatchObject({ site });
  await expect(check(manifestSha)).rejects.toThrow(/provenance digest/);
  await writeFile(join(site, 'assets', 'declass.min.css'), 'unverified');
  await expect(check(hash(evidence))).rejects.toThrow(/site digest/);
  await writeFile(join(directory, 'SHA256SUMS'), 'tampered manifest');
  await expect(check(hash(evidence))).rejects.toThrow(/manifest digest/);
});

test('live verification checks the official endpoint and fails on stale CSS or network outcome', async ({}, testInfo) => {
  const site = testInfo.outputPath('site');
  await mkdir(join(site, 'assets'), { recursive: true });
  await mkdir(join(site, 'getting-started'), { recursive: true });
  const routes = {
    '/': 'Home', '/getting-started/': 'Guide', '/site.css': 'Site',
    '/assets/declass.css': 'Readable', '/assets/declass.min.css': 'Minified', '/assets/LICENSE': 'License',
  };
  for (const [url, bytes] of Object.entries(routes)) {
    await writeFile(join(site, url, url.endsWith('/') ? 'index.html' : ''), bytes);
  }
  const native = 'https://fixture.azurestaticapps.net/';
  let stale = false;
  const fetcher: typeof fetch = async input => {
    const url = new URL(String(input));
    const pathname = url.pathname as keyof typeof routes;
    return new Response(stale && pathname === '/assets/declass.min.css' ? 'Old bytes' : routes[pathname], {
      headers: { 'content-type': pathname.endsWith('.css') ? 'text/css' : 'text/html' },
    });
  };
  const verify = (reported = native, request = fetcher) => verifyPublishedSite(site, new URL(native), reported, native, request, async () => {});
  await expect(verify()).resolves.toBeUndefined();
  await expect(verify('https://wrong.azurestaticapps.net/')).rejects.toThrow(/configured production endpoint/);
  stale = true;
  await expect(verify()).rejects.toThrow(/Published bytes differ/);
  await expect(verify(native, async () => new Response(null, { status: 503 }))).rejects.toThrow(/HTTP failure/);
});
