import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFile, readFile, readdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { productionBaseURL, siteDigest } from '../docs/production.mts';
import { checkDocumentation } from '../docs/check.mts';
import { githubAPI } from './github-api.mts';
import { assertMaintainer } from './release-control.mts';
import { compareStableVersions, git, gitOutput, parseReleaseTag, releaseContentNames, selectHighestStableRelease } from './release-policy.mts';
import { verifyLatestStableRelease } from './verify-release.mts';

const workflow = '.github/workflows/docs.yml';
const mainRef = 'refs/heads/main';
const productionEnvironment = 'documentation-production';
const workflowBot = 'github-actions[bot]';
const cutoverFailure = {
  repository: 'KaiKorla/declass-css',
  commit: 'b86364d68cce652810789aad78903c9074751152',
  deployment: '8640566656',
  status: 25132289370,
  run: '50117315520',
  job: '154531065524',
};
const sha = /^[a-f0-9]{40}$/;
const sha256 = /^[a-f0-9]{64}$/;
const numericId = /^[1-9][0-9]*$/;
const siteInputs = ['docs/content/', 'docs/templates/', 'docs/static/'];
const controlInputs = [
  'docs', 'tools', workflow, '.github/actions/setup-zola', 'package.json', 'package-lock.json',
  'playwright.config.ts', 'test/browser/docs.spec.ts', 'test/helpers/colors.ts', 'test/public-tokens.tsv', 'test/server.ts',
];
type API = ReturnType<typeof githubAPI>;
type Release = Awaited<ReturnType<typeof verifyLatestStableRelease>>;

function required(env: NodeJS.ProcessEnv, name: string) {
  const value = env[name];
  assert(value, `${name} is required`);
  return value;
}

function object(value: unknown): Record<string, unknown> {
  assert(value && typeof value === 'object' && !Array.isArray(value), 'Invalid deployment evidence record');
  return value as Record<string, unknown>;
}

function id(value: unknown) {
  assert(typeof value === 'number' && Number.isSafeInteger(value) && value > 0, 'Invalid native GitHub ID');
  return String(value);
}

function digest(bytes: Uint8Array) {
  return createHash('sha256').update(bytes).digest('hex');
}

async function assertProtectedMain(api: API, expected: string) {
  const main = object(await api.json('/branches/main'));
  assert(main.name === 'main' && main.protected === true, 'Production documentation requires protected main');
  assert.equal(object(main.commit).sha, expected, 'Main advanced during validation. Start a fresh request');
}

export function hasWebsiteInputs(paths: string[]) {
  return paths.some(path => path === 'docs/zola.toml' ||
    (siteInputs.some(prefix => path.startsWith(prefix)) && !path.startsWith('docs/static/assets/')));
}

export function assertProductionRun(env: NodeJS.ProcessEnv, event: Record<string, unknown>) {
  assert.equal(env.GITHUB_RUN_ATTEMPT, '1', 'Start a fresh production request instead of rerunning jobs');
  assert.equal(env.GITHUB_REF, mainRef, 'Production requests must run on main');
  assert.equal(env.GITHUB_WORKFLOW_REF, `${env.GITHUB_REPOSITORY}/${workflow}@${mainRef}`);
  const repo = object(event.repository);
  assert.equal(repo.full_name, env.GITHUB_REPOSITORY);
  assert.equal(repo.default_branch, 'main');
  assert(['push', 'workflow_dispatch'].includes(env.GITHUB_EVENT_NAME ?? ''), 'Unsupported production documentation event');
}

export async function authorizeReleaseHandoff(api: API, runId: string) {
  assert(numericId.test(runId), 'Invalid release notification run ID');
  const attempt = `/actions/runs/${runId}/attempts/1`;
  const run = object(await api.json(attempt));
  const tag = run.head_branch;
  const commit = run.head_sha;
  assert.equal(id(run.id), runId);
  assert.equal(run.run_attempt, 1);
  assert.equal(run.event, 'release');
  assert.equal(object(run.head_repository).full_name, api.repository);
  assert(typeof tag === 'string' && !parseReleaseTag(tag).prerelease, 'Expected a stable release notification');
  assert(typeof commit === 'string' && sha.test(commit));
  assert([workflow, `${workflow}@${tag}`, `${workflow}@refs/tags/${tag}`, `${workflow}@${commit}`].includes(String(run.path)));
  const actor = object(run.actor);
  const triggeringActor = object(run.triggering_actor);
  assert(actor.type === 'User' && triggeringActor.type === 'User'
    && typeof actor.login === 'string' && typeof triggeringActor.login === 'string', 'Expected human publication actors');
  await assertMaintainer(api, { GITHUB_ACTOR: actor.login, GITHUB_TRIGGERING_ACTOR: triggeringActor.login });
  const release = object(await api.json(`/releases/tags/${tag}`));
  assert(release.draft === false && release.prerelease === false && release.immutable === true
    && release.tag_name === tag && release.target_commitish === commit,
  'Release notification no longer matches an immutable published stable release');
  const name = `Stable notification ${tag} / ${id(release.id)} / ${commit}`;
  const result = object(await api.json(`${attempt}/jobs?per_page=100`));
  assert(Array.isArray(result.jobs) && result.total_count === result.jobs.length, 'Incomplete notification job evidence');
  const jobs = result.jobs.map(object).filter(job => job.name === name);
  assert(jobs.length === 1 && jobs[0]?.status === 'completed' && jobs[0].conclusion === 'success',
    'Missing successful stable release notification');
}

export async function authorizeDocumentationRequest(
  env: NodeJS.ProcessEnv, event: Record<string, unknown>, api: API, cwd: string,
) {
  assertProductionRun(env, event);
  if (env.GITHUB_EVENT_NAME === 'push') {
    const before = event.before;
    const after = event.after;
    assert(event.ref === mainRef && event.created === false && event.deleted === false && event.forced === false
      && typeof before === 'string' && sha.test(before) && typeof after === 'string' && sha.test(after)
      && after === env.GITHUB_SHA, 'Expected a verifiable fast-forward push to main');
    git(['merge-base', '--is-ancestor', before, after], cwd);
    git(['merge-base', '--is-ancestor', after, 'refs/remotes/origin/main'], cwd);
    return hasWebsiteInputs(gitOutput(['diff', '--name-only', '--no-renames', '-z', before, after, '--'], cwd).split('\0'));
  }

  const inputs = object(event.inputs ?? {});
  assert(!inputs.tag, 'Production recovery cannot override the release tag');
  const sender = object(event.sender);
  if (inputs.release_run_id) {
    assert(typeof inputs.release_run_id === 'string' && sender.type === 'Bot' && sender.login === workflowBot
      && env.GITHUB_ACTOR === workflowBot && env.GITHUB_TRIGGERING_ACTOR === workflowBot,
    'Only the same-repository release relay can request an automated dispatch');
    await authorizeReleaseHandoff(api, inputs.release_run_id);
  } else {
    assert(sender.type === 'User' && sender.login === env.GITHUB_ACTOR, 'Manual recovery requires a human maintainer');
    await assertMaintainer(api, env);
  }
  return true;
}

export function assertWorkflowRevision(env: NodeJS.ProcessEnv, target: string, cwd: string) {
  const source = required(env, 'GITHUB_WORKFLOW_SHA');
  assert(sha.test(source) && sha.test(target));
  git(['merge-base', '--is-ancestor', source, target], cwd);
  assert.equal(git(['rev-parse', `${source}:${workflow}`], cwd), git(['rev-parse', `${target}:${workflow}`], cwd),
    'Workflow definition changed on main. Start a fresh request');
}

export function assertCurrentDocumentation(commit: string, main: string, cwd: string) {
  assert(sha.test(commit) && sha.test(main));
  git(['merge-base', '--is-ancestor', commit, main], cwd);
  assert.equal(git(['diff', '--name-only', commit, main, '--', ...controlInputs], cwd), '',
    'Documentation or its validation controls changed on main. Start a fresh request');
}

export async function verifyArtifact(directory: string, expected: { provenanceSha256: string; docsCommit: string; baseURL: URL }) {
  const entries = await readdir(directory, { withFileTypes: true });
  assert.deepEqual(entries.filter(entry => entry.isFile()).map(entry => entry.name).sort(), ['SHA256SUMS', 'provenance.json'],
    'Unexpected documentation artifact evidence files');
  assert(entries.length === 3 && entries.some(entry => entry.name === 'site' && entry.isDirectory()),
    'Unexpected documentation artifact site tree');
  const evidence = await readFile(join(directory, 'provenance.json'));
  assert(sha256.test(expected.provenanceSha256) && digest(evidence) === expected.provenanceSha256,
    'Documentation provenance digest mismatch');
  const provenance = object(JSON.parse(evidence.toString('utf8')));
  assert.equal(provenance.docsCommit, expected.docsCommit, 'Documentation commit mismatch');
  assert.equal(provenance.baseURL, expected.baseURL.href, 'Production base URL changed');
  const manifest = await readFile(join(directory, 'SHA256SUMS'));
  assert.equal(digest(manifest), provenance.manifestSha256, 'Artifact release manifest digest mismatch');
  const site = join(directory, 'site');
  assert.equal(await siteDigest(site), provenance.siteSha256, 'Documentation site digest mismatch');
  await checkDocumentation(site, { baseURL: expected.baseURL, checksums: new TextDecoder('utf-8', { fatal: true }).decode(manifest) });
  return { provenance, site };
}

export function assertCurrentRelease(
  provenance: Record<string, unknown>, release: Pick<Release, 'tag' | 'releaseId' | 'commit' | 'tagObject' | 'provenance'>,
) {
  for (const [field, expected] of Object.entries({
    cssTag: release.tag, releaseId: release.releaseId, releaseCommit: release.commit, tagObject: release.tagObject,
    manifestSha256: release.provenance.manifest, releaseRunId: release.provenance.runId, releaseRunAttempt: release.provenance.runAttempt,
  })) {
    assert.equal(provenance[field], expected, `Verified stable release changed (${field}). Start a fresh request`);
  }
}

function releaseIdentity(value: string) {
  const [tag, releaseId, ...rest] = value.split('/');
  assert(tag && releaseId && rest.length === 0 && numericId.test(releaseId) && !parseReleaseTag(tag).prerelease,
    'Expected a stable release tag and ID');
  return { tag, releaseId };
}

export function assertDeploymentFloor(selected: { tag: string; releaseId: string }, baseline: string) {
  const floor = releaseIdentity(baseline);
  const order = compareStableVersions(selected.tag, floor.tag);
  assert(order > 0 || (order === 0 && selected.releaseId === floor.releaseId), 'Stable deployment would downgrade or change the same tag identity');
}

function assertCutoverStoppedBeforeUpload(job: Record<string, unknown>, run: Record<string, unknown>) {
  assert(run.event === 'push' && run.status === 'completed' && run.conclusion === 'failure'
    && job.name === 'Deploy stable v1.0.0 / 485305451 / artifact 17145107314',
  'Missing failed T10.6 cutover run evidence');
  assert(Array.isArray(job.steps), 'Missing T10.6 cutover step evidence');
  const steps = job.steps.map(object);
  for (const [number, name, conclusion] of [
    [6, 'Revalidate deployment inputs before upload', 'failure'],
    [7, 'Upload only the prebuilt static site', 'skipped'],
    [8, 'Verify the deployed site and CSS before reporting success', 'skipped'],
  ] as const) {
    const matches = steps.filter(step => step.name === name || step.number === number);
    assert(matches.length === 1 && matches[0]?.number === number && matches[0].name === name
      && matches[0].status === 'completed' && matches[0].conclusion === conclusion,
    'T10.6 cutover step evidence does not prove that the run stopped before upload');
  }
}

export async function verifyDeploymentHistory(api: API, env: NodeJS.ProcessEnv, release: Pick<Release, 'tag' | 'releaseId'>) {
  assertDeploymentFloor(release, required(env, 'DOCS_DEPLOYMENT_BASELINE'));
  const currentRun = required(env, 'GITHUB_RUN_ID');
  // A third record rules out recovery. Normal deployments still use the latest prior record.
  const deployments = await api.json<unknown>(`/deployments?environment=${productionEnvironment}&per_page=3`);
  assert(Array.isArray(deployments) && deployments.length > 0 && deployments.length <= 3, 'Missing native production deployment history');
  assert(api.repository !== cutoverFailure.repository || deployments.length > 1, 'Missing retained T10.6 deployment record');
  const seen = new Set<string>();
  for (const [index, raw] of deployments.slice(0, 2).entries()) {
    const deployment = object(raw);
    assert.equal(deployment.environment, productionEnvironment);
    const deploymentId = id(deployment.id);
    assert(!seen.has(deploymentId), 'Duplicate production deployment record');
    seen.add(deploymentId);
    const statuses = await api.json<unknown>(`/deployments/${deploymentId}/statuses?per_page=1`);
    assert(Array.isArray(statuses) && statuses.length === 1, 'Missing native production deployment status');
    const status = object(statuses[0]);
    const log = new URL(String(status.log_url));
    const prefix = `/${api.repository}/actions/runs/`;
    const match = /^([1-9][0-9]*)\/job\/([1-9][0-9]*)$/.exec(log.pathname.slice(prefix.length));
    assert(log.origin === 'https://github.com' && log.pathname.startsWith(prefix) && match, 'Missing native deployment job link');
    const [, runId, jobId] = match;
    if (index === 0) {
      assert(runId === currentRun && deployment.sha === env.GITHUB_SHA && status.state === 'in_progress',
        'Cannot identify the active production deployment');
      continue;
    }
    const recovery = status.state === 'failure';
    assert(runId !== currentRun && (status.state === 'success' || (
      recovery && api.repository === cutoverFailure.repository && deployments.length === 2
      && deploymentId === cutoverFailure.deployment && deployment.sha === cutoverFailure.commit
      && deployment.ref === 'main' && env.GITHUB_SHA !== cutoverFailure.commit
      && status.id === cutoverFailure.status && runId === cutoverFailure.run && jobId === cutoverFailure.job
    )), 'Previous production outcome requires maintainer reconciliation');
    const job = object(await api.json(`/actions/jobs/${jobId}`));
    const run = object(await api.json(`/actions/runs/${runId}/attempts/1`));
    assert(id(job.id) === jobId && id(job.run_id) === runId && job.run_attempt === 1 && job.status === 'completed'
      && job.conclusion === status.state && job.head_sha === deployment.sha && run.head_sha === deployment.sha
      && id(run.id) === runId && run.run_attempt === 1 && run.head_branch === 'main'
      && (run.event === 'push' || run.event === 'workflow_dispatch')
      && (run.path === workflow || run.path === `${workflow}@refs/heads/main`)
      && object(run.head_repository).full_name === api.repository, 'Previous deployment lacks trusted workflow evidence');
    if (recovery) {
      assertCutoverStoppedBeforeUpload(job, run);
      break;
    }
    const previous = /^Deploy stable (v[^ /]+) \/ ([1-9][0-9]*) \/ artifact ([1-9][0-9]*)$/.exec(String(job.name));
    assert(previous, 'Previous deployment lacks its release and artifact identity');
    assertDeploymentFloor(release, `${previous[1]}/${previous[2]}`);
    return;
  }
  const cutover = env.DOCS_BOOTSTRAP_COMMIT ?? '';
  assert(sha.test(cutover) && env.GITHUB_EVENT_NAME === 'push' && env.GITHUB_RUN_ATTEMPT === '1'
    && env.GITHUB_SHA === cutover && env.DOCS_COMMIT === cutover,
  'First production deployment requires the designated T10.6 cutover push and artifact');
}

export async function verifyPublishedSite(
  site: string, base: URL, reported: string, nativeEndpoint: string,
  fetcher: typeof fetch = fetch, retry: () => Promise<unknown> = () => delay(5000),
) {
  const native = productionBaseURL(nativeEndpoint);
  assert(native.protocol === 'https:' && native.hostname.endsWith('.azurestaticapps.net') && native.pathname === '/'
    && !native.port && productionBaseURL(reported).href === native.href, 'Azure action did not report the configured production endpoint');
  const files = new Map([
    ['', 'index.html'], ['getting-started/', 'getting-started/index.html'], ['site.css', 'site.css'],
  ]);
  for (const name of releaseContentNames) files.set(`assets/${name}`, `assets/${name}`);
  const expected = await Promise.all([...files].map(async ([url, file]) =>
    ({ url, file, hash: digest(await readFile(join(site, file))) })));
  for (let attempt = 1; ; attempt++) {
    try {
      await Promise.all([...new Set([base.href, native.href])].flatMap(origin => expected.map(async ({ url, file, hash }) => {
        const target = new URL(url, origin);
        target.searchParams.set('deployment-check', hash);
        const response = await fetcher(target, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15_000) });
        assert.equal(response.status, 200, `Public documentation HTTP failure for ${target.pathname}`);
        const type = response.headers.get('content-type') ?? '';
        if (file.endsWith('.css')) assert.match(type, /^text\/css\b/i);
        if (file.endsWith('.html')) assert.match(type, /^text\/html\b/i);
        assert.equal(digest(new Uint8Array(await response.arrayBuffer())), hash, `Published bytes differ at ${target.pathname}`);
      })));
      return;
    } catch (error) {
      if (attempt === 5) throw error;
      await retry();
    }
  }
}

async function main(env = process.env) {
  const command = process.argv[2];
  const cwd = process.cwd();
  const output = async (value: string) => appendFile(required(env, 'GITHUB_OUTPUT'), `${value}\n`);
  if (command === 'capture') {
    const evidence = await readFile('build/docs-production/provenance.json');
    const provenance = object(JSON.parse(evidence.toString('utf8')));
    assert(typeof provenance.cssTag === 'string' && typeof provenance.releaseId === 'string');
    releaseIdentity(`${provenance.cssTag}/${provenance.releaseId}`);
    await output(`provenance_sha256=${digest(evidence)}\ncss_tag=${provenance.cssTag}\nrelease_id=${provenance.releaseId}`);
    return;
  }

  if (command === 'live') {
    await verifyPublishedSite('candidate/site', productionBaseURL(required(env, 'DOCS_BASE_URL')),
      required(env, 'SWA_REPORTED_URL'), required(env, 'DOCS_SWA_URL'));
    console.log('Verified public documentation and release asset bytes.');
    return;
  }

  const event = object(JSON.parse(await readFile(required(env, 'GITHUB_EVENT_PATH'), 'utf8')));
  const api = githubAPI(env);
  const head = git(['rev-parse', 'refs/remotes/origin/main'], cwd);
  assertWorkflowRevision(env, head, cwd);
  if (command === 'authorize') {
    const eligible = await authorizeDocumentationRequest(env, event, api, cwd);
    assert.equal(git(['rev-parse', 'HEAD'], cwd), head);
    if (eligible) await assertProtectedMain(api, head);
    await output(`eligible=${eligible}\ndocs_commit=${head}`);
    return;
  }

  assert.equal(command, 'freshness', 'Expected authorize, capture, freshness or live');
  assertProductionRun(env, event);
  const baseURL = productionBaseURL(required(env, 'DOCS_BASE_URL'));
  const native = productionBaseURL(required(env, 'DOCS_SWA_URL'));
  assert(baseURL.protocol === 'https:' && baseURL.pathname === '/', 'Production Static Web Apps requires a qualified HTTPS root URL');
  assert(native.protocol === 'https:' && native.hostname.endsWith('.azurestaticapps.net') && !native.port
    && native.pathname === '/', 'Configure the native Azure Static Web Apps HTTPS endpoint');
  const artifactId = required(env, 'ARTIFACT_ID');
  const artifactDigest = required(env, 'ARTIFACT_DIGEST');
  assert(numericId.test(artifactId) && sha256.test(artifactDigest), 'Missing build artifact ID or digest');
  const artifact = object(await api.json(`/actions/artifacts/${artifactId}`));
  assert(id(artifact.id) === artifactId && artifact.expired === false && artifact.digest === `sha256:${artifactDigest}`
    && artifact.name === `documentation-${env.GITHUB_RUN_ID}-${env.GITHUB_RUN_ATTEMPT}`
    && id(object(artifact.workflow_run).id) === env.GITHUB_RUN_ID, 'Artifact metadata is not bound to this run');
  const docsCommit = required(env, 'DOCS_COMMIT');
  const { provenance } = await verifyArtifact(required(env, 'DOCS_ARTIFACT_DIR'),
    { provenanceSha256: required(env, 'PROVENANCE_SHA256'), docsCommit, baseURL });
  assertCurrentDocumentation(docsCommit, head, cwd);
  const release = await verifyLatestStableRelease(env, fetch, cwd);
  assertCurrentRelease(provenance, release);
  await verifyDeploymentHistory(api, env, release);
  const [selected] = await Promise.all([selectHighestStableRelease(api.releases()), assertProtectedMain(api, head)]);
  assert(selected.tag === release.tag && String(selected.id) === release.releaseId && selected.commit === release.commit,
    'Stable release inventory changed during final validation. Start a fresh request');
}

if (basename(process.argv[1] ?? '') === 'docs-deployment.mts') {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
