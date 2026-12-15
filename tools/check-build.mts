// Verify CLI artifacts; CSS parsing, bundling and minification belong to Lightning CSS.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { assertLicensedCSS } from './license-css.mts';

const files = ['declass.css', 'declass.min.css', 'LICENSE'];
const license = readFileSync('LICENSE');
const readOutputs = () => files.map(file => {
  const bytes = readFileSync(`build/${file}`);
  assert(bytes.length > 0, `${file} must not be empty`);
  if (file === 'LICENSE') assert.deepEqual(bytes, license, 'Distributed LICENSE must match the source exactly');
  else {
    assert(!/@import\b/i.test(bytes.toString('utf8')), `${file} must be self-contained`);
    assertLicensedCSS(bytes, license.toString('utf8'));
  }
  return bytes;
});

const first = readOutputs();
assert(process.env.npm_execpath, 'Run this check with npm run build:check');
const repeat = spawnSync(process.execPath, [process.env.npm_execpath, 'run', 'build'], {
  stdio: 'inherit', timeout: 30_000,
});
if (repeat.error) throw repeat.error;
assert.equal(repeat.status, 0, 'Repeated build failed');
const second = readOutputs();
const records = files.map((file, index) => {
  const bytes = second[index]!;
  assert.deepEqual(bytes, first[index], `${file} differs between identical builds`);
  return { file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
});
writeFileSync('build/SHA256SUMS', records.map(record => `${record.sha256}  ${record.file}\n`).join(''));
writeFileSync('build/sizes.json', `${JSON.stringify(records, null, 2)}\n`);
console.table(records);
