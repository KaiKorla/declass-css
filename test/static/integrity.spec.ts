import { expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { repository, runNative, shell, shellPath, sourceContract, test } from '../helpers/shell.js';

function cssChecks(checkout: string) {
  const result = runNative('test/check-css.sh', ['--root', checkout], { cwd: dirname(checkout) });
  const rows = result.stdout.trim().split('\n').map(line => line.split('\t'));
  expect(rows.map(row => row[0])).toEqual([
    'static.public-token-interface', 'static.token-dependencies',
  ]);
  for (const row of rows) expect(row).toHaveLength(3);
  const loading = sourceContract(checkout);
  const checks: Record<string, string> = {
    'static.module-loading': loading.status === 0 ? 'PASS' : 'FAIL',
    ...Object.fromEntries(rows.map(([id, status]) => [id, status])),
  };
  return {
    ...result,
    status: loading.status || result.status,
    loading,
    checks,
  };
}

test('all eight layers, 53 public token names/defaults and dependencies are intact', () => {
  expect(cssChecks(repository)).toMatchObject({ status: 0, loading: { status: 0 } });
  const manifest = readFileSync(join(repository, 'test/public-tokens.tsv'), 'utf8')
    .split('\n').filter(line => line && !line.startsWith('#'));
  expect(manifest).toHaveLength(53);
  expect(new Set(manifest.map(line => line.split('\t')[0])).size).toBe(53);
  for (const row of manifest) expect(row.split('\t')[0]).toMatch(/^--declass-[a-z0-9-]+$/);
});

test('source and token checks work from an unrelated directory and a checkout path containing spaces', ({ checkout }) => {
  const result = cssChecks(checkout);
  expect(result.status, result.stderr).toBe(0);
  expect(Object.values(result.checks)).toEqual(['PASS', 'PASS', 'PASS']);
});

const mutations = [
  { name: 'reordered cascade layers', file: 'src/semantic.css', before: '@layer tokens, themes', after: '@layer themes, tokens', gate: 'static.module-loading' },
  { name: 'conditional module imports', file: 'src/semantic.css', before: 'layer(print);', after: 'layer(print) print;', gate: 'static.module-loading' },
  { name: 'mismatched import layers', file: 'src/semantic.css', before: 'layer(base);', after: 'layer(forms);', gate: 'static.module-loading' },
  { name: 'imports outside the source module directory', file: 'src/semantic.css', before: '"base.css"', after: '"../base.css"', gate: 'static.module-loading' },
  { name: 'comment-like text within an import filename', file: 'src/semantic.css', before: '"base.css"', after: '"ba/* hidden */se.css"', gate: 'static.module-loading' },
  { name: 'split at-rule keywords', file: 'src/semantic.css', before: '@layer', after: '@lay er', gate: 'static.module-loading' },
  { name: 'duplicate public tokens', file: 'src/tokens.css', before: '--declass-space-1: 0.25rem;', after: '--declass-space-1: 0.25rem; --declass-space-1: 0.25rem;', gate: 'static.public-token-interface' },
  { name: 'missing public tokens', file: 'src/tokens.css', before: '--declass-space-1: 0.25rem;', after: '', gate: 'static.public-token-interface' },
  { name: 'changed defaults with identical token names', file: 'src/tokens.css', before: '--declass-space-1: 0.25rem;', after: '--declass-space-1: 9rem;', gate: 'static.public-token-interface' },
  { name: 'invalid whitespace within dimensions', file: 'src/tokens.css', before: '--declass-space-1: 0.25rem;', after: '--declass-space-1: 0.25 rem;', gate: 'static.public-token-interface' },
  { name: 'missing calc operator whitespace', file: 'src/tokens.css', before: '0.95rem + 0.25vw', after: '0.95rem+0.25vw', gate: 'static.public-token-interface' },
  { name: 'whitespace separating a CSS function name', file: 'src/tokens.css', before: 'clamp(1rem,', after: 'clamp (1rem,', gate: 'static.public-token-interface' },
  { name: 'unknown public-token references', file: 'src/tokens.css', before: 'var(--declass-font-sans)', after: 'var(--declass-no-such-token)', gate: 'static.token-dependencies' },
  { name: 'public-token dependency cycles', file: 'src/tokens.css', before: 'var(--declass-font-sans)', after: 'var(--declass-font-body)', gate: 'static.token-dependencies' },
  { name: 'changed spacing inside a quoted font name', file: 'src/tokens.css', before: '"Segoe UI"', after: '"SegoeUI"', gate: 'static.public-token-interface' },
];

for (const { name, file, before, after, gate } of mutations) {
  test(`CSS integrity rejects ${name}`, ({ checkout }) => {
    const path = join(checkout, file);
    const source = readFileSync(path, 'utf8');
    expect(source).toContain(before);
    writeFileSync(path, source.replace(before, after));
    const result = cssChecks(checkout);
    expect(result.status).toBe(1);
    expect(result.checks[gate]).toBe('FAIL');
  });
}

test('CSS dependency validation includes the demo stylesheet', ({ checkout }) => {
  appendFileSync(join(checkout, 'examples/demo.css'), '\n:root { color: var(--declass-unknown-demo-token); }\n');
  expect(cssChecks(checkout).checks['static.token-dependencies']).toBe('FAIL');
});

for (const file of ['src/tokens.css', 'src/themes.css', 'src/forms.css', 'src/print.css', 'examples/demo.css']) {
  for (const kind of ['declaration', 'reference'] as const) {
    test(`CSS integrity rejects a legacy token ${kind} in ${file}`, ({ checkout }) => {
      const rule = kind === 'declaration' ? '--sf-color-accent: red;' : 'color: var(--sf-color-accent);';
      appendFileSync(join(checkout, file), `\n:root { ${rule} }\n`);
      const result = cssChecks(checkout);
      expect(result.status).toBe(1);
      expect(result.checks[kind === 'declaration' ? 'static.public-token-interface' : 'static.token-dependencies']).toBe('FAIL');
    });
  }
}

test('legacy names in comments and quoted content are not executable tokens', ({ checkout }) => {
  appendFileSync(join(checkout, 'examples/demo.css'), `
/* --sf-color-accent: red; color: var(--sf-color-accent); */
:root::before { content: "--sf-color-accent: red; var(--sf-color-accent)"; }
`);
  expect(cssChecks(checkout).status).toBe(0);
});

for (const [name, addition] of [
  ['duplicate imports', '@import url("base.css") layer(base);'],
  ['unlayered entry rules', 'body { color: red; }'],
  ['unterminated entry comments', '/* unfinished'],
]) {
  test(`source entry contract rejects ${name}`, ({ checkout }) => {
    appendFileSync(join(checkout, 'src/semantic.css'), `\n${addition}\n`);
    const result = cssChecks(checkout);
    expect(result.status).toBe(1);
    expect(result.checks['static.module-loading']).toBe('FAIL');
    expect(result.checks['static.public-token-interface']).toBe('PASS');
    expect(result.checks['static.token-dependencies']).toBe('PASS');
  });
}

test('CSS checks allow multiline comments and harmless formatting', ({ checkout }) => {
  const path = join(checkout, 'src/tokens.css');
  writeFileSync(path, readFileSync(path, 'utf8').replace('--declass-space-1: 0.25rem;', '--declass-space-1 /* note\n continued */ :\n 0.25rem;'));
  const entry = join(checkout, 'src/semantic.css');
  writeFileSync(entry, readFileSync(entry, 'utf8')
    .replace('@layer tokens, themes', '@layer /* declaration\n note */ tokens ,\n themes')
    .replace('url("base.css") layer(base)', "url( 'base.css' ) /* import note */ layer( base )"));
  expect(cssChecks(checkout).status).toBe(0);
});

test('CSS checks fail for missing modules', ({ checkout }) => {
  rmSync(join(checkout, 'src/forms.css'));
  const result = cssChecks(checkout);
  expect(result.status).toBe(1);
  expect(Object.values(result.checks)).toEqual(['FAIL', 'FAIL', 'FAIL']);
  expect(result.loading.detail).toContain('src/forms.css');
  expect(result.stdout).toContain('Missing or unreadable stylesheet:');
  expect(result.stdout).toContain('src/forms.css');
});

test('a missing source entry fails its contract while token-only auditing remains available', ({ checkout }) => {
  rmSync(join(checkout, 'src/semantic.css'));
  const result = cssChecks(checkout);
  expect(result.status).toBe(1);
  expect(result.loading.detail).toContain('src/semantic.css');
  expect(Object.values(result.checks)).toEqual(['FAIL', 'PASS', 'PASS']);
});

test('CSS checks fail for unterminated comments', ({ checkout }) => {
  appendFileSync(join(checkout, 'src/tokens.css'), '/* unfinished');
  expect(cssChecks(checkout).status).toBe(1);
});

test('the token audit shell utility has valid POSIX syntax and rejects invalid usage', () => {
  expect(runNative('test/check-css.sh', ['unknown-command']).status).toBe(2);
  // -n is passed to the interpreter, rather than to the utility being checked.
  const syntax = spawnSync(shell, ['-n', shellPath(join(repository, 'test/check-css.sh'))], { encoding: 'utf8' });
  expect(syntax.status, syntax.stderr).toBe(0);
});
