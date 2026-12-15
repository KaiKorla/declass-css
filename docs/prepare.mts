// Copy only current build outputs; the native framework source stays in src/.
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { assertLicensedCSS } from '../tools/license-css.mts';

await mkdir('docs/static/assets', { recursive: true });
const license = await readFile('LICENSE', 'utf8');
for (const name of ['declass.css', 'declass.min.css']) {
  const source = `build/${name}`;
  const bytes = await readFile(source);
  assert(bytes.length > 0 && !/@import\b/i.test(bytes.toString('utf8')), `${name} must be a complete standalone bundle`);
  assertLicensedCSS(bytes, license);
  await copyFile(source, `docs/static/assets/${name}`);
}
await copyFile('LICENSE', 'docs/static/assets/LICENSE');
