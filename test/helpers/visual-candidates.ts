import { chromium, firefox, webkit } from '@playwright/test';
import type { JSONReport, JSONReportSuite } from '@playwright/test/reporter';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export const visualCandidateRoot = 'test/visual-candidates';
export const visualSnapshotNames = ['light', 'dark'].flatMap(scheme => [
  ...['blue', 'green', 'violet', 'orange'].map(palette => ({ name: `overview-${palette}-${scheme}.png`, width: 1024, height: 900 })),
  ...['forms-focus', 'scoped-themes', 'dialog', 'popover', 'media', 'media-controls']
    .map(scene => ({ name: `${scene}-${scheme}.png`, width: 320, height: 900 })),
]);
const browsers = { chromium, firefox, webkit };
type Project = keyof typeof browsers;
type Environment = Record<string, string | undefined>;
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const message = (error: unknown) => error instanceof Error ? error.message : String(error);

export function inspectVisualCandidates(root: string, project: string) {
  const files: { path: string; width: number; height: number; bytes: number; sha256: string }[] = [];
  const errors: string[] = [];
  const expected = new Map(visualSnapshotNames.map(image => [
    `snapshots/browser/visual.spec.ts/${project}-linux/${image.name}`, image,
  ]));
  const visit = (directory: string) => {
    for (const entry of readdirSync(directory).sort()) {
      const path = join(directory, entry);
      const name = relative(root, path).replaceAll('\\', '/');
      const stat = lstatSync(path);
      if (stat.isDirectory()) visit(path);
      else if (!stat.isFile()) errors.push(`Candidate is not a regular file: ${name}`);
      else if (!expected.has(name)) errors.push(`Unexpected candidate path: ${name}`);
      else {
        const bytes = readFileSync(path);
        if (bytes.length < 33 || !bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
          || bytes.readUInt32BE(8) !== 13 || bytes.toString('ascii', 12, 16) !== 'IHDR') {
          errors.push(`Invalid PNG header: ${name}`);
          continue;
        }
        const width = bytes.readUInt32BE(16);
        const height = bytes.readUInt32BE(20);
        const dimensions = expected.get(name)!;
        if (width !== dimensions.width || height !== dimensions.height) {
          errors.push(`Wrong dimensions: ${name} is ${width}x${height}; expected ${dimensions.width}x${dimensions.height}`);
        }
        files.push({ path: name, width, height, bytes: bytes.length, sha256: sha256(bytes) });
      }
    }
  };
  const snapshots = join(root, 'snapshots');
  if (existsSync(snapshots) && lstatSync(snapshots).isDirectory()) visit(snapshots);
  else errors.push('Candidate snapshot directory is missing or is not a directory');
  for (const name of expected.keys()) {
    if (!files.some(file => file.path === name)) errors.push(`Missing candidate: ${name}`);
  }
  if (files.length !== visualSnapshotNames.length) errors.push(`Expected 20 candidate PNGs; found ${files.length}`);
  return { expectedCount: visualSnapshotNames.length, files, errors };
}

export function writeVisualCandidateManifest(root: string, captureOutcome: string | undefined,
  inventory: ReturnType<typeof inspectVisualCandidates>, provenance: object, errors: string[]) {
  const problems = [...errors, ...inventory.errors];
  if (captureOutcome !== 'success') problems.push(`Candidate capture outcome: ${captureOutcome ?? 'missing'}`);
  const manifest = {
    status: 'HUMAN REVIEW REQUIRED',
    complete: problems.length === 0,
    captureOutcome: captureOutcome ?? 'missing',
    expectedCount: inventory.expectedCount,
    generatedCount: inventory.files.length,
    provenance,
    files: inventory.files,
    errors: problems,
    acceptance: 'Candidates are unapproved. Human review of every image and a later comparison with snapshot updating disabled are required.',
  };
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync(join(root, 'SHA256SUMS'), inventory.files.map(file => `${file.sha256}  ${file.path}\n`).join(''));
  return manifest;
}

export async function finalizeVisualCandidates(cwd = process.cwd(), env: Environment = process.env) {
  const root = join(cwd, visualCandidateRoot);
  const errors: string[] = [];
  const attempt = <T>(description: string, operation: () => T): T | null => {
    try { return operation(); }
    catch (error) { errors.push(`${description}: ${message(error)}`); return null; }
  };
  const command = (file: string, args: string[]) => {
    const result = spawnSync(file, args, { cwd, encoding: 'utf8', timeout: 30_000, maxBuffer: 4 * 1024 * 1024 });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`${file} exited ${result.status}: ${result.stderr.trim()}`);
    return result.stdout.trim();
  };
  const read = (path: string) => readFileSync(join(cwd, path));
  const sourceSha = attempt('Git HEAD', () => command('git', ['rev-parse', '--verify', 'HEAD']));
  if (!/^[0-9a-f]{40}$/.test(env.DECLASS_SOURCE_SHA ?? '') || sourceSha !== env.DECLASS_SOURCE_SHA) {
    errors.push('DECLASS_SOURCE_SHA must be the complete SHA of the checked-out HEAD');
  }
  const hosted = env.GITHUB_ACTIONS === 'true' && env.RUNNER_OS === 'Linux'
    && env.RUNNER_ENVIRONMENT === 'github-hosted' && process.platform === 'linux'
    && env.GITHUB_EVENT_NAME === 'workflow_dispatch' && env.DECLASS_VISUAL_PROFILE === 'extended';
  if (!hosted) errors.push('Candidate provenance requires a GitHub-hosted Linux manual extended dispatch');
  const project = env.PROJECT ?? '';
  const validProject = Object.hasOwn(browsers, project);
  if (!validProject) errors.push('PROJECT must be chromium, firefox or webkit');
  for (const name of ['GITHUB_WORKFLOW_SHA', 'GITHUB_WORKFLOW_REF', 'GITHUB_REPOSITORY', 'GITHUB_RUN_ID', 'GITHUB_RUN_ATTEMPT', 'ImageOS', 'ImageVersion']) {
    if (!env[name]) errors.push(`Missing runner provenance: ${name}`);
  }
  if (!/^[0-9a-f]{40}$/.test(env.GITHUB_WORKFLOW_SHA ?? '')) errors.push('Workflow provenance requires a complete GITHUB_WORKFLOW_SHA');
  const playwrightVersion = attempt('Installed Playwright version', () => JSON.parse(read('node_modules/@playwright/test/package.json').toString()).version as string);
  const lockedVersion = attempt('Locked Playwright version', () => JSON.parse(read('package-lock.json').toString()).packages['node_modules/@playwright/test'].version as string);
  if (playwrightVersion !== lockedVersion || lockedVersion !== '1.64.1') errors.push('Installed and locked Playwright must both be 1.64.1');
  const browserManifestBytes = attempt('Browser revision manifest', () => read('node_modules/playwright-core/browsers.json'));
  const browserManifest = browserManifestBytes && attempt('Parse browser revision manifest', () => JSON.parse(browserManifestBytes.toString()) as {
    browsers: { name: string; revision: string; browserVersion?: string }[];
  });
  const selectedBrowser = browserManifest?.browsers.find(browser => browser.name === project);
  if (!selectedBrowser) errors.push('Selected engine is missing from the locked browser manifest');
  let runtime: { version: string; executable: string } | null = null;
  if (hosted && validProject && errors.length === 0) {
    try {
      const server = await browsers[project as Project].launchServer({ headless: true });
      try {
        const browser = await browsers[project as Project].connect(server.wsEndpoint());
        try { runtime = { version: browser.version(), executable: server.process().spawnfile }; }
        finally { await browser.close(); }
      } finally { await server.close(); }
    } catch (error) { errors.push(`Runtime browser metadata: ${message(error)}`); }
  }
  if (runtime && runtime.version !== selectedBrowser?.browserVersion) errors.push('Runtime browser version differs from its pinned browser manifest');
  const report = attempt('Candidate capture report', () => JSON.parse(read(`${visualCandidateRoot}/test-results/results.json`).toString()) as JSONReport);
  if (!existsSync(join(root, 'playwright-report/index.html'))) errors.push('Candidate HTML report is missing');
  let reportedTests = 0;
  if (report) attempt('Validate candidate report', () => {
    const visit = (suites: JSONReportSuite[]) => {
      for (const suite of suites) {
        for (const spec of suite.specs) for (const test of spec.tests) {
          reportedTests++;
          if (test.projectName !== project || test.status !== 'expected' || test.expectedStatus !== 'passed'
            || test.results.length !== 1 || test.results[0].status !== 'passed') errors.push(`Unsuccessful or unexpected candidate test: ${spec.title}`);
        }
        visit(suite.suites ?? []);
      }
    };
    visit(report.suites);
    if (reportedTests !== 20 || report.errors.length) errors.push(`Candidate report requires 20 passing tests and no report errors; found ${reportedTests} tests, ${report.errors.length} errors`);
  });
  const fonts = attempt('Font inventory', () => command('fc-list', ['--format', '%{file}\t%{family}\t%{style}\t%{fontversion}\n']).split('\n').sort().join('\n'));
  mkdirSync(root, { recursive: true });
  if (fonts !== null) writeFileSync(join(root, 'fonts.txt'), `${fonts}\n`);
  const provenance = {
    project, sourceSha, requestedSourceSha: env.DECLASS_SOURCE_SHA,
    workflowSha: env.GITHUB_WORKFLOW_SHA, workflowRef: env.GITHUB_WORKFLOW_REF,
    sourceRef: env.GITHUB_REF,
    runUrl: `${env.GITHUB_SERVER_URL ?? 'https://github.com'}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}/attempts/${env.GITHUB_RUN_ATTEMPT}`,
    runId: env.GITHUB_RUN_ID, runAttempt: env.GITHUB_RUN_ATTEMPT,
    playwrightVersion, lockedVersion, selectedBrowser, browserManifest, runtime,
    browserManifestSha256: browserManifestBytes && sha256(browserManifestBytes),
    packageLockSha256: attempt('Lockfile digest', () => sha256(read('package-lock.json'))),
    runner: { os: env.RUNNER_OS, arch: process.arch, environment: env.RUNNER_ENVIRONMENT, imageOS: env.ImageOS, imageVersion: env.ImageVersion,
      osRelease: attempt('Linux release', () => readFileSync('/etc/os-release', 'utf8')) },
    node: process.version, npm: attempt('npm version', () => command('npm', ['--version'])),
    fontInventory: fonts === null ? null : {
      path: 'fonts.txt', sha256: sha256(Buffer.from(`${fonts}\n`)),
      files: [...new Set(fonts.split('\n').map(line => line.split('\t')[0]))].sort().map(path => ({
        path, sha256: attempt(`Font digest ${path}`, () => sha256(readFileSync(path))),
      })),
    },
    fontMatches: ['system-ui', 'sans-serif', 'serif', 'monospace'].map(family => ({ family,
      match: attempt(`Font match ${family}`, () => command('fc-match', [family, '--format', '%{file}\t%{family}\t%{style}\n'])) })),
    approvedBaselineChanges: attempt('Approved baseline integrity', () => command('git', ['status', '--porcelain', '--untracked-files=all', '--', 'test/baselines'])),
    sourceTreeChanges: attempt('Exact source integrity', () => command('git', ['status', '--porcelain', '--untracked-files=all'])),
    reportedTests,
  };
  if (provenance.approvedBaselineChanges) errors.push('Approved baseline tree changed during candidate capture');
  if (provenance.sourceTreeChanges) errors.push('Candidate source tree differs from the recorded source commit');
  const inventory = attempt('Candidate inventory', () => inspectVisualCandidates(root, project))
    ?? { expectedCount: visualSnapshotNames.length, files: [], errors: ['Candidate inventory could not be read'] };
  const manifest = writeVisualCandidateManifest(root, env.CANDIDATE_CAPTURE_OUTCOME, inventory, provenance, errors);
  const summary = `HUMAN REVIEW REQUIRED: ${project} candidate capture ${manifest.complete ? 'complete' : 'INCOMPLETE'} (${inventory.files.length}/20 PNGs). Artifact manifest: ${visualCandidateRoot}/manifest.json. Candidate generation does not establish an approved comparison pass.\n`;
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, summary);
  process.stdout.write(summary);
  return manifest;
}

if (process.argv[1] && /[\\/]test[\\/]helpers[\\/]visual-candidates\.ts$/.test(resolve(process.argv[1]))) {
  finalizeVisualCandidates().then(manifest => { if (!manifest.complete) process.exitCode = 1; })
    .catch(error => { process.stderr.write(`${message(error)}\n`); process.exitCode = 1; });
}
