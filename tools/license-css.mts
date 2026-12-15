// Package notices only; Lightning CSS owns all CSS parsing and transformation.
import assert from 'node:assert/strict';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';

export function licenseBanner(license: string): string {
  assert(license.startsWith('MIT License\n') && license.endsWith('\n') && !license.includes('\r'),
    'LICENSE must retain its canonical LF text');
  assert(!license.includes('*/'), 'LICENSE must fit in a CSS comment');
  return `/*!\n${license}*/\n`;
}

export function assertLicensedCSS(bytes: Uint8Array, license: string): void {
  const css = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const banner = licenseBanner(license);
  assert(css.startsWith(banner), 'Standalone CSS must begin with the complete unchanged LICENSE');
  assert.equal(css.indexOf(banner, banner.length), -1, 'Standalone CSS must contain only one license banner');
  assert(css.slice(banner.length).trim().length > 0, 'Licensed CSS must contain stylesheet rules');
}

function packageLicense(): void {
  const license = readFileSync('LICENSE', 'utf8');
  const banner = licenseBanner(license);
  for (const name of ['declass.css', 'declass.min.css']) {
    const path = `build/${name}`;
    const css = readFileSync(path, 'utf8');
    assert(!css.includes(banner), `${name} has already been packaged; rebuild with Lightning CSS first`);
    const bytes = Buffer.from(banner + css);
    assertLicensedCSS(bytes, license);
    writeFileSync(path, bytes);
  }
  copyFileSync('LICENSE', 'build/LICENSE');
}

if (basename(process.argv[1] ?? '') === 'license-css.mts') packageLicense();
