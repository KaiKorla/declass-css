import { expect, test, type TestInfo } from '@playwright/test';
import type { JSONReport } from '@playwright/test/reporter';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { assertDocumentationSmoke, productionBaseURL, siteDigest, verifySiteAssets } from '../../docs/production.mts';

test('production admits only the exact additional example navigation stylesheet', async ({}, testInfo) => {
  const { output, verified } = await productionFixture(testInfo);
  const navigation = join(output, 'example-navigation.css');
  await writeFile(navigation, '#example-navigation { display: flex; }');
  await expect(verifySiteAssets(output, verified)).resolves.toBeUndefined();
  await expect(siteDigest(output)).resolves.toMatch(/^[a-f0-9]{64}$/);

  await writeFile(navigation, '@import "site.css";');
  await expect(siteDigest(output)).rejects.toThrow(/cannot import other CSS/);
  await writeFile(navigation, '#example-navigation { display: flex; }');
  await writeFile(join(output, 'assets', 'example-navigation.css'), '#example-navigation { display: flex; }');
  await expect(siteDigest(output)).rejects.toThrow(/Unexpected stylesheet.*assets\/example-navigation\.css/);
});

async function productionFixture(testInfo: TestInfo) {
  const output = testInfo.outputPath('site');
  const files = {
    'declass.css': 'body { color: blue; }',
    'declass.min.css': 'body{color:blue}',
    LICENSE: 'Fixture license',
  };
  await mkdir(join(output, 'assets'), { recursive: true });
  for (const [name, text] of Object.entries(files)) await writeFile(join(output, 'assets', name), text);
  return { output, verified: new Map(Object.entries(files).map(([name, text]) => [name, Buffer.from(text)])) };
}

test('production docs reject a checkout sheet substituted for released CSS', async ({}, testInfo) => {
  const { output, verified } = await productionFixture(testInfo);
  await writeFile(join(output, 'assets', 'declass.min.css'), 'body{color:red}');
  await expect(verifySiteAssets(output, verified)).rejects.toThrow(/differs from verified release/);
});

test('production docs reject an unexpected framework asset', async ({}, testInfo) => {
  const { output, verified } = await productionFixture(testInfo);
  await writeFile(join(output, 'assets', 'unreleased.css'), 'body{color:red}');
  await expect(verifySiteAssets(output, verified)).rejects.toThrow(/framework asset inventory/);
});

test('production base URL rejects transport credentials, query, fragments and unsafe mount paths', () => {
  for (const base of ['file:///tmp/site', 'https://user:pass@docs.example.org/', 'https://docs.example.org/?site=one',
    'https://docs.example.org/#docs', 'https://docs.example.org/a%2Fb', 'https://docs.example.org/a//b']) {
    expect(() => productionBaseURL(base)).toThrow(/production base URL/);
  }
  expect(productionBaseURL('https://docs.example.org/manual').href).toBe('https://docs.example.org/manual/');
});

test('production smoke requires actual passes from every selected test', () => {
  const pass = { projectName: 'chromium', expectedStatus: 'passed', status: 'expected', results: [{ status: 'passed', retry: 0 }] };
  const report = (cases: unknown[]) => ({
    errors: [], stats: { expected: cases.length }, suites: [{ specs: [{ tests: cases }] }],
  }) as unknown as JSONReport;
  const cases = Array.from({ length: 7 }, () => pass);
  expect(assertDocumentationSmoke(report(cases))).toBe(7);
  expect(() => assertDocumentationSmoke(report([pass]))).toThrow(/must execute once and pass/);
  for (const invalid of [
    [], [{ ...pass, results: [{ status: 'passed', retry: 1 }] }], [{ ...pass, projectName: 'firefox' }],
    [{ ...pass, status: 'skipped', results: [] }],
    [{ ...pass, expectedStatus: 'failed', results: [{ status: 'failed' }] }],
    [{ ...pass, expectedStatus: 'failed', status: 'unexpected' }],
    [{ ...pass, results: [{ status: 'failed' }, { status: 'passed' }] }],
  ]) {
    expect(() => assertDocumentationSmoke(report([...cases.slice(1), ...invalid]))).toThrow(/must execute once and pass/);
  }
});
