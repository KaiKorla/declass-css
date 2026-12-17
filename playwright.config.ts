import { defineConfig } from '@playwright/test';

// Browser-free integrity checks do not need a listening socket.
const selectedProjects = process.argv.flatMap((arg, i) =>
  arg.startsWith('--project=') ? [arg.slice(10)] :
    ['--project', '-p'].includes(arg) ? [process.argv[i + 1]] : []);
const staticOnly = selectedProjects.length === 1 && selectedProjects[0] === 'static';
const productionDocs = !!process.env.DECLASS_DOCS_OUTPUT;
// Explicit candidate capture uses the same tests without touching approved PNGs
// or overwriting the preceding comparison's reports.
const candidates = process.env.DECLASS_VISUAL_CANDIDATES === '1';
const evidenceRoot = candidates ? 'test/visual-candidates/' : '';

export default defineConfig({
  testDir: './test',
  testIgnore: ['**/artifacts/**', '**/baselines/**', '**/visual-candidates/**'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  expect: {
    timeout: 5_000,
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', scale: 'css', maxDiffPixels: 0, threshold: 0 },
  },
  updateSnapshots: 'none',
  snapshotPathTemplate: candidates
    ? '{testDir}/visual-candidates/snapshots/{testFilePath}/{projectName}-{platform}/{arg}{ext}'
    : '{testDir}/baselines/{testFilePath}/{projectName}-{platform}/{arg}{ext}',
  outputDir: `${evidenceRoot}test-results`,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: `${evidenceRoot}playwright-report` }],
    ['junit', { outputFile: `${evidenceRoot}test-results/results.xml` }],
    ['json', { outputFile: `${evidenceRoot}test-results/results.json` }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
    colorScheme: 'light',
    // Reduction is tested explicitly. Its tiny universal transition can defer
    // synchronous computed-color observations when themes change.
    reducedMotion: 'no-preference',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: staticOnly ? undefined : {
    command: productionDocs ? 'node test/server.ts'
      : process.env.DECLASS_DOCS_PREBUILT === '1'
        ? 'npm run build && node test/server.ts'
        : 'npm run docs:build && node test/server.ts',
    url: `http://127.0.0.1:4173${productionDocs ? process.env.DECLASS_DOCS_BASE_PATH : '/declass-css/'}`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
  projects: [
    { name: 'static', testMatch: 'static/**/*.spec.ts' },
    { name: 'chromium', testMatch: 'browser/**/*.spec.ts', use: { browserName: 'chromium' } },
    { name: 'firefox', testMatch: 'browser/**/*.spec.ts', use: { browserName: 'firefox' } },
    { name: 'webkit', testMatch: 'browser/**/*.spec.ts', use: { browserName: 'webkit' } },
    { name: 'edge', testMatch: 'browser/**/*.spec.ts', grep: /@platform/, use: { browserName: 'chromium', channel: 'msedge' } },
    { name: 'webkit-macos', testMatch: 'browser/**/*.spec.ts', grep: /@platform/, use: { browserName: 'webkit' } },
  ],
});
