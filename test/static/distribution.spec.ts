import { expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { repository, test } from '../helpers/shell.js';
import { assertLicensedCSS, licenseBanner } from '../../tools/license-css.mts';

const files = ['declass.css', 'declass.min.css', 'LICENSE'];
const license = readFileSync(join(repository, 'LICENSE'), 'utf8');
const banner = licenseBanner(license);
const compiler = join(repository, 'node_modules/lightningcss-cli', process.platform === 'win32' ? 'lightningcss.exe' : 'lightningcss');

function compile(path: string, minify: boolean) {
  const output = `${path}.compiled.css`;
  const result = spawnSync(compiler, ['--bundle', '--targets', 'chrome 123, firefox 121, safari 17.5',
    ...(minify ? ['--minify'] : []), path, '-o', output], { encoding: 'utf8', timeout: 15_000 });
  if (result.error) throw result.error;
  expect(result.status, result.stderr).toBe(0);
  return readFileSync(output, 'utf8');
}

// Exercise the real npm interface in disposable checkouts, including paths with
// spaces. Use the installed CLI; fixtures need no second dependency installation.
function build(checkout: string, command = 'build') {
  cpSync(join(repository, 'package.json'), join(checkout, 'package.json'));
  cpSync(join(repository, 'LICENSE'), join(checkout, 'LICENSE'));
  mkdirSync(join(checkout, 'tools'), { recursive: true });
  cpSync(join(repository, 'tools/check-build.mts'), join(checkout, 'tools/check-build.mts'));
  cpSync(join(repository, 'tools/license-css.mts'), join(checkout, 'tools/license-css.mts'));
  if (!process.env.npm_execpath) throw new Error('Run tests through npm or npx');
  const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', command], {
    cwd: checkout,
    env: { ...process.env, PATH: `${join(repository, 'node_modules/.bin')}${delimiter}${process.env.PATH}` },
    encoding: 'utf8', timeout: 30_000,
  });
  if (result.error) throw result.error;
  return result;
}

const outputs = (checkout: string) => files.map(file => readFileSync(join(checkout, 'build', file)));

test('the CLI builds nonempty self-contained readable and minified stylesheets', ({ checkout }) => {
  const result = build(checkout);
  expect(result.status, result.stderr).toBe(0);
  const [readable, minified] = outputs(checkout);
  expect(readable!.length).toBeGreaterThan(0);
  expect(minified!.length).toBeGreaterThan(0);
  expect(minified!.length).toBeLessThan(readable!.length);
  for (const bytes of [readable!, minified!]) {
    expect(bytes.toString()).not.toMatch(/@import\b/i);
    expect(bytes.toString()).not.toContain('--sf-');
    expect(bytes.toString()).not.toContain(checkout);
    expect(() => assertLicensedCSS(bytes, license)).not.toThrow();
    // Keep modern native features instead of producing a legacy fallback build.
    for (const feature of ['@layer', 'light-dark(', 'oklch(', ':where(', ':has(', '@media print']) {
      expect(bytes.toString()).toContain(feature);
    }
  }
  expect(readFileSync(join(checkout, 'build/LICENSE'), 'utf8')).toBe(license);
});

test('license packaging leaves compiler output unchanged and both variants parse and minify equivalently', ({ checkout }) => {
  expect(build(checkout).status).toBe(0);
  for (const [index, file] of files.slice(0, 2).entries()) {
    const css = readFileSync(join(checkout, 'build', file!), 'utf8');
    expect(css.slice(banner.length)).toBe(compile(join(checkout, 'src/semantic.css'), index === 1));
    const reminified = compile(join(checkout, 'build', file!), true);
    expect(() => assertLicensedCSS(Buffer.from(reminified), license)).not.toThrow();
    expect(reminified).toBe(compile(join(checkout, 'build/declass.min.css'), true));
  }
});

test('the pinned compiler preserves important license comments while dropping ordinary comments', ({ checkout }) => {
  const path = join(checkout, 'notice.css');
  for (const important of [false, true]) {
    writeFileSync(path, `/*${important ? '!' : ''}\n${license}*/\nbody { color: red; }\n`);
    for (const minify of [false, true]) {
      const css = compile(path, minify);
      expect(css.includes(license)).toBe(important);
      if (important) expect(() => assertLicensedCSS(Buffer.from(css), license)).not.toThrow();
    }
  }
});

test('notice validation rejects missing, partial, altered and repeated license text', () => {
  for (const css of [
    'body{}', '/*! MIT */\nbody{}', `${banner.replace('Kai Korla', 'Altered')}body{}`, `${banner}${banner}body{}`,
  ]) expect(() => assertLicensedCSS(Buffer.from(css), license)).toThrow();
});

test('repeated clean builds are deterministic and leave all source bytes unchanged', ({ checkout }) => {
  const sourceFiles = ['semantic', 'tokens', 'themes', 'base', 'typography', 'structure', 'content', 'forms', 'print'];
  const sources = () => sourceFiles.map(file => readFileSync(join(checkout, `src/${file}.css`)));
  const before = sources();
  expect(build(checkout).status).toBe(0);
  const first = outputs(checkout);
  rmSync(join(checkout, 'build'), { recursive: true });
  expect(build(checkout).status).toBe(0);
  expect(outputs(checkout)).toEqual(first);
  expect(sources()).toEqual(before);
});

test('build:check records exact sizes and SHA-256 for both reproducible outputs and LICENSE', ({ checkout }) => {
  const result = build(checkout, 'build:check');
  expect(result.status, result.stderr).toBe(0);
  const records = JSON.parse(readFileSync(join(checkout, 'build/sizes.json'), 'utf8'));
  const expected = outputs(checkout).map((bytes, index) => ({
    file: files[index], bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
  }));
  expect(records).toEqual(expected);
  expect(readFileSync(join(checkout, 'build/SHA256SUMS'), 'utf8'))
    .toBe(expected.map(record => `${record.sha256}  ${record.file}\n`).join(''));
});

test('a missing imported module fails the actual build with its importing entry', ({ checkout }) => {
  rmSync(join(checkout, 'src/forms.css'));
  const result = build(checkout);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('semantic.css');
});

test('invalid CSS fails rather than silently dropping the broken declaration', ({ checkout }) => {
  writeFileSync(join(checkout, 'src/forms.css'), 'input { color: rgb( }');
  const result = build(checkout);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('forms.css');
});

test('bundles require no generated artifact or independent version metadata as input', ({ checkout }) => {
  expect(existsSync(join(checkout, 'build'))).toBe(false);
  expect(existsSync(join(checkout, 'VERSION'))).toBe(false);
  const result = build(checkout);
  expect(result.status, result.stderr).toBe(0);
  const pkg = JSON.parse(readFileSync(join(checkout, 'package.json'), 'utf8'));
  expect(pkg.private).toBe(true);
  expect(pkg).not.toHaveProperty('version');
});
