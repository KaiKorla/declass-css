import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { JSONReport, JSONReportSuite } from '@playwright/test/reporter';

// Playwright's "expected" total combines passing checks with test.fail() failures.
// Keep those outcomes separate without changing the test command's exit status.
const label = process.env.REPORT_LABEL ?? 'Local validation';
const lines = [`### ${label}`, '', `Revision: ${process.env.DECLASS_SOURCE_SHA ?? process.env.GITHUB_SHA ?? 'local working tree'}`, ''];
const reverseModalTitle = 'reverse modal traversal retains focus after two Shift+Tab presses @platform';
const reverseModalFailure = 'Error: Shift+Tab modal containment: '
  + '{"input":"Shift+Tab 2","active":{"tag":"BODY","id":""},"hasFocus":false,"modal":true,"contained":false}\n\n';
const iframeFocusTitle = 'Tab enters the local frame and preserves a visible native focus outline';
const iframeFocusFailure = 'Error: expect(locator).toBeFocused() failed\n\n'
  + "Locator:  locator('#media-iframe').contentFrame().getByRole('link', { name: 'Open the full example' })\n"
  + 'Expected: focused\nReceived: inactive\n';
const matchesIframeFailure = (message?: string) =>
  message?.replace(/\x1b\[[0-9;]*m/g, '').startsWith(iframeFocusFailure);
let blocked = false;
try {
  const report: JSONReport = JSON.parse(readFileSync(process.argv[2] ?? 'test-results/results.json', 'utf8'));
  if (!Array.isArray(report.suites) || !Array.isArray(report.errors)) throw new Error('Invalid Playwright JSON report');
  const emptyCounts = () => ({ passed: 0, browserFailures: 0, unexpectedFailures: 0, unexpectedPasses: 0, skipped: 0, flaky: 0, unclassified: 0 });
  const counts = emptyCounts();
  type Counts = typeof counts;
  const groups = new Map<string, { project: string; scope: string; counts: Counts }>();
  const limitations: string[] = [];
  const unverified = new Set<string>();
  const manualGates = new Set<string>();
  const text = (value: string) => value.replaceAll('|', '\\|').replace(/\s*\n\s*/g, ' ');
  function visit(suites: JSONReportSuite[]) {
    for (const suite of suites) {
      for (const spec of suite.specs) {
        for (const test of spec.tests) {
          const result = test.results.at(-1);
          const scope = spec.tags?.includes('@visual') || /(?:^|\s)@visual(?:\s|$)/.test(spec.title) ? 'Visual' : 'Functional / static';
          const groupKey = JSON.stringify([test.projectName, scope]);
          if (!groups.has(groupKey)) {
            groups.set(groupKey, { project: test.projectName, scope, counts: emptyCounts() });
          }
          const known = test.annotations.find(annotation => annotation.type === 'documented-browser-limitation');
          // test.fail() can also absorb an unrelated fixture teardown failure.
          // Accept only the sole terminal assertion from this exact guarded test.
          const knownReverseFailure = known && spec.file === 'browser/accessibility.spec.ts'
            && spec.title === reverseModalTitle && ['webkit', 'webkit-macos'].includes(test.projectName)
            && test.results.length === 1 && result?.errors.length === 1
            && result.error?.message?.startsWith(reverseModalFailure)
            && result.errors[0].message?.startsWith(reverseModalFailure);
          const knownIframeFailure = known && known.description?.startsWith('Managed Firefox 157.0/r1555 on Linux:')
            && spec.file === 'browser/accessibility.spec.ts'
            && spec.title === iframeFocusTitle && test.projectName === 'firefox'
            && test.results.length === 1 && result?.errors.length === 1
            && result.attachments.some(attachment => attachment.name === 'iframe-keyboard-focus')
            && matchesIframeFailure(result.error?.message) && matchesIframeFailure(result.errors[0].message);
          let outcome: keyof Counts;
          if (test.status === 'expected' && test.expectedStatus === 'passed' && result?.status === 'passed') outcome = 'passed';
          else if (test.status === 'expected' && test.expectedStatus === 'failed' && result?.status === 'failed' && (knownReverseFailure || knownIframeFailure)) {
            outcome = 'browserFailures';
            limitations.push(`- ${test.projectName}: ${spec.title} — ${known.description ?? 'See test annotation.'}`);
          } else if (test.status === 'unexpected') {
            if (test.expectedStatus === 'failed' && result?.status === 'passed') outcome = 'unexpectedPasses';
            else outcome = 'unexpectedFailures';
          } else if (test.status === 'skipped') outcome = 'skipped';
          else if (test.status === 'flaky') outcome = 'flaky';
          else outcome = 'unclassified';
          counts[outcome]++;
          groups.get(groupKey)!.counts[outcome]++;

          const context = `${text(test.projectName)} / ${scope}: ${text(spec.title)}`;
          const annotations = [...test.annotations, ...(result?.annotations ?? [])];
          for (const annotation of annotations) {
            if (annotation.type === 'unsupported-native-capability'
              || (annotation.type === 'native-command-support' && annotation.description === 'false')) {
              unverified.add(`- ${context} — ${text(annotation.type)}: ${text(annotation.description ?? 'No details supplied.')}`);
            } else if (annotation.type === 'manual-release-gate') {
              manualGates.add(`- ${context} — ${text(annotation.description ?? 'Manual verification required.')}`);
            }
          }
          if (outcome === 'skipped') {
            const reasons = annotations.filter(annotation => ['skip', 'fixme'].includes(annotation.type))
              .map(annotation => annotation.description).filter((reason): reason is string => !!reason);
            unverified.add(`- ${context} — skipped: ${text([...new Set(reasons)].join('; ') || 'No reason supplied; capability remains unverified.')}`);
          }
        }
      }
      visit(suite.suites ?? []);
    }
  }
  visit(report.suites);
  if (Object.values(counts).reduce((sum, value) => sum + value, 0) === 0) throw new Error('Report contains no test results');
  lines.push('Counts are test cases. Playwright JSON does not enumerate successful assertions; failed cases can include assertion, setup or infrastructure errors.', '',
    '| Outcome | Test cases |', '| --- | ---: |',
    `| Passed | ${counts.passed} |`,
    `| Documented browser failures (expected, still failing) | ${counts.browserFailures} |`,
    `| Unexpected failures (blocking; investigate framework or infrastructure cause) | ${counts.unexpectedFailures} |`,
    `| Unexpected passes (blocking; review/remove expected-failure annotation) | ${counts.unexpectedPasses} |`,
    `| Skipped (unverified) | ${counts.skipped} |`,
    `| Flaky (blocking) | ${counts.flaky} |`,
    `| Unclassified test outcomes (blocking) | ${counts.unclassified} |`,
    `| Report/infrastructure errors (blocking, separate from test cases) | ${report.errors.length} |`, '',
    '| Project | Validation scope | Passed | Expected failures | Unexpected failures | Unexpected passes | Skipped | Flaky | Unclassified |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const group of groups.values()) {
    const c = group.counts;
    lines.push(`| ${text(group.project)} | ${group.scope} | ${c.passed} | ${c.browserFailures} | ${c.unexpectedFailures} | ${c.unexpectedPasses} | ${c.skipped} | ${c.flaky} | ${c.unclassified} |`);
  }
  lines.push('');
  if (![...groups.values()].some(group => group.scope === 'Visual')) {
    lines.push('No @visual cases selected. This run does not establish approved visual baseline readiness.', '');
  } else {
    lines.push('Visual outcomes are separate from functional outcomes. Visual failures still block this invocation; approved references and human review remain release requirements.', '');
  }
  if (limitations.length) lines.push('Known browser failures (still failing):', '', ...limitations, '');
  if (unverified.size) lines.push('Unsupported or skipped capabilities (unverified):', '', ...unverified, '');
  if (manualGates.size) lines.push('Manual release gates reported by executed cases:', '', ...manualGates, '');
  blocked = counts.unexpectedFailures + counts.unexpectedPasses + counts.flaky + counts.unclassified + report.errors.length > 0;
} catch (error) {
  blocked = true;
  lines.push(`Test infrastructure/report defect: ${error instanceof Error ? error.message : String(error)}`, '');
}
lines.push('Expected browser failures remain failed capabilities; their precise browser/automation/OS cause may be unresolved.',
  'Native Safari keyboard verification, assistive technology, real zoom/preferences, native print review and all other manual gates in docs/content/development/releasing.md remain unverified.', '');
const summary = `${lines.join('\n')}\n`;
mkdirSync('test-results', { recursive: true });
writeFileSync('test-results/ci-summary.md', summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
process.stdout.write(summary);
if (blocked) process.exitCode = 1;
