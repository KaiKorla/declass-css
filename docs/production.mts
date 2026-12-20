// Build and validate a static documentation artifact from reviewed Git and release inputs.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import type { JSONReport, JSONReportSuite } from '@playwright/test/reporter';
import { git, releaseContentNames } from '../tools/release-policy.mts';
import { comparePublishedBuild, verifyLatestStableRelease } from '../tools/verify-release.mts';
import { checkDocumentation } from './check.mts';

export function productionBaseURL(value: string) {
  const base = new URL(value);
  assert((base.protocol === 'https:' || base.protocol === 'http:') && !base.username && !base.password
    && base.href === base.origin + base.pathname && /^\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]*$/.test(base.pathname),
  'Use an HTTP(S) production base URL with a plain path and no credentials, query or fragment');
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  return base;
}

async function treeFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return treeFiles(path);
    assert(entry.isFile(), `Unexpected non-regular file in documentation tree: ${path}`);
    return [path];
  }))).flat();
}

export async function siteDigest(site: string) {
  const files = (await treeFiles(site)).sort();
  const records = await Promise.all(files.map(async file => {
    const path = relative(site, file).split(sep).join('/');
    if (/\.css$/i.test(path)) {
      assert(['site.css', 'example-navigation.css', 'assets/declass.css', 'assets/declass.min.css'].includes(path),
        `Unexpected stylesheet in production documentation: ${path}`);
    }
    const bytes = await readFile(file);
    if (path === 'site.css' || path === 'example-navigation.css') {
      assert(!/@import\b/i.test(bytes.toString('utf8')), 'Site stylesheet cannot import other CSS');
    }
    return [path, createHash('sha256').update(bytes).digest('hex')];
  }));
  return createHash('sha256').update(JSON.stringify(records)).digest('hex');
}

export function assertDocumentationSmoke(report: JSONReport) {
  assert(Array.isArray(report.errors) && report.errors.length === 0, 'Production documentation smoke reported infrastructure errors');
  function tests(suites: JSONReportSuite[]): JSONReportSuite['specs'][number]['tests'] {
    return suites.flatMap(suite => [...suite.specs.flatMap(spec => spec.tests), ...tests(suite.suites ?? [])]);
  }
  const cases = tests(report.suites);
  assert(cases.length > 0 && cases.length === report.stats.expected && cases.every(test =>
    test.projectName === 'chromium' && test.expectedStatus === 'passed' && test.status === 'expected'
    && test.results.length === 1 && test.results[0]?.status === 'passed'),
  'Every production documentation smoke case must execute once and pass in Chromium');
  return cases.length;
}

export async function buildProductionDocs(environment = process.env, fetcher: typeof fetch = fetch, cwd = process.cwd()) {
  const docsCommit = environment.DOCS_COMMIT ?? '';
  assert(/^[a-f0-9]{40}$/.test(docsCommit), 'DOCS_COMMIT must identify an exact trusted main commit');
  assert.equal(git(['rev-parse', 'HEAD'], cwd), docsCommit, 'Check out DOCS_COMMIT before building production documentation');
  git(['merge-base', '--is-ancestor', docsCommit, 'refs/remotes/origin/main'], cwd);
  git(['diff', '--quiet', docsCommit, '--', 'package.json', 'package-lock.json', 'playwright.config.ts',
    'test/browser/docs.spec.ts', 'test/helpers/colors.ts', 'test/public-tokens.tsv', 'test/server.ts'], cwd);
  assert(environment.DOCS_BASE_URL, 'DOCS_BASE_URL is required');
  const baseURL = productionBaseURL(environment.DOCS_BASE_URL);
  const npm = environment.npm_execpath;
  assert(npm, 'Run with npm run docs:build:production');
  const artifact = resolve(cwd, environment.DOCS_ARTIFACT_DIR ?? 'build/docs-production');
  const existing = await lstat(artifact).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
  });
  assert(!existing, 'Choose an artifact directory that does not yet exist');

  // Never send GitHub credentials to a build, site generator or browser subprocess.
  const childEnv: NodeJS.ProcessEnv = { ...environment, GH_TOKEN: undefined, GITHUB_TOKEN: undefined };
  function run(command: string, args: string[], directory = cwd, env = childEnv) {
    const result = spawnSync(command, args, { cwd: directory, env, stdio: 'inherit', timeout: 10 * 60_000 });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, `Failed to run ${command} ${args[0] ?? ''}`);
  }
  const release = await verifyLatestStableRelease(environment, fetcher, cwd);
  const work = await mkdtemp(join(tmpdir(), 'declass-production-docs-'));
  let stagedArtifact: string | undefined;
  try {
    const taggedSource = join(work, 'tagged-source');
    run('git', ['clone', '--quiet', '--shared', '--no-checkout', '--no-tags', '--', cwd, taggedSource]);
    run('git', ['checkout', '--quiet', '--detach', release.commit], taggedSource);
    assert.equal(git(['rev-parse', 'HEAD'], taggedSource), release.commit);
    run(process.execPath, [npm, 'ci', '--no-audit', '--no-fund'], taggedSource);
    run(process.execPath, [npm, 'run', 'build:check'], taggedSource);
    await comparePublishedBuild({
      PUBLISHED_CHECKSUMS_B64: release.checksumsBase64,
      RELEASE_BUILD_DIR: join(taggedSource, 'build'),
    });

    const archive = join(work, 'docs.tar');
    run('git', ['archive', '--format=tar', `--output=${archive}`, docsCommit, 'docs/content', 'docs/templates', 'docs/static', 'docs/zola.toml']);
    run('tar', ['-xf', archive, '-C', work]);
    const docs = join(work, 'docs');
    await treeFiles(docs);
    const assets = join(docs, 'static', 'assets');
    await mkdir(assets);
    await Promise.all(releaseContentNames.map(name => writeFile(join(assets, name), release.files.get(name)!, { flag: 'wx' })));
    await writeFile(join(docs, 'release.json'), JSON.stringify({ tag: release.tag }), { flag: 'wx' });
    await rm(join(docs, 'static', '.nojekyll'), { force: true });
    const zola = spawnSync('zola', ['--version'], { env: childEnv, encoding: 'utf8', timeout: 30_000 });
    if (zola.error) throw zola.error;
    assert.equal(zola.status, 0, 'Unable to identify Zola version');
    const zolaVersion = zola.stdout.trim();
    assert(/^zola \S+$/.test(zolaVersion), 'Unexpected Zola version output');

    await mkdir(dirname(artifact), { recursive: true });
    stagedArtifact = await mkdtemp(join(dirname(artifact), '.declass-docs-'));
    const site = join(stagedArtifact, 'site');
    run('zola', ['--root', docs, 'check', '--skip-external-links']);
    run('zola', ['--root', docs, 'build', '--base-url', baseURL.href, '--output-dir', site]);
    await checkDocumentation(site, { baseURL, checksums: release.checksums });
    const siteSha256 = await siteDigest(site);

    const report = join(work, 'smoke.json');
    run(process.execPath, [npm, 'run', 'test:docs', '--', '--project=chromium', '--reporter=list,json',
      '--output', join(work, 'test-results')], cwd, {
      ...childEnv,
      CI: '1',
      DECLASS_VISUAL_CANDIDATES: undefined,
      DECLASS_DOCS_OUTPUT: site,
      DECLASS_DOCS_BASE_PATH: baseURL.pathname,
      DECLASS_DOCS_CSS_REFERENCE: join(assets, 'declass.min.css'),
      PLAYWRIGHT_JSON_OUTPUT_FILE: report,
    });
    const passed = assertDocumentationSmoke(JSON.parse(await readFile(report, 'utf8')));
    assert.equal(await siteDigest(site), siteSha256, 'Production site changed during smoke validation');

    const provenance = {
      docsCommit, baseURL: baseURL.href, zolaVersion, siteSha256,
      cssTag: release.tag, releaseId: release.releaseId, releaseCommit: release.commit,
      tagObject: release.tagObject, manifestSha256: release.provenance.manifest,
      releaseRunId: release.provenance.runId, releaseRunAttempt: release.provenance.runAttempt,
      chromiumSmokeTests: passed,
    };
    await writeFile(join(stagedArtifact, 'provenance.json'), `${JSON.stringify(provenance, null, 2)}\n`);
    await writeFile(join(stagedArtifact, 'SHA256SUMS'), release.manifest);
    await rename(stagedArtifact, artifact);
    console.log(`Validated static documentation artifact: ${artifact}\n${JSON.stringify(provenance, null, 2)}`);
    return provenance;
  } finally {
    if (stagedArtifact) await rm(stagedArtifact, { recursive: true, force: true });
    await rm(work, { recursive: true, force: true });
  }
}

if (basename(process.argv[1] ?? '') === 'production.mts') {
  buildProductionDocs().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
