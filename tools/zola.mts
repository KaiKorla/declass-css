import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { basename } from 'node:path';

const releases = 'https://api.github.com/repos/getzola/zola/releases/latest';

export async function verifiedZola(fetcher: typeof fetch = fetch) {
  const response = await fetcher(releases, { redirect: 'error', signal: AbortSignal.timeout(30_000) });
  assert(response.ok, `Zola release lookup failed (HTTP ${response.status})`);
  const release = await response.json() as {
    tag_name: string; draft: boolean; prerelease: boolean;
    assets: { name: string; browser_download_url: string; digest: string; state: string }[];
  };
  const tag = release.tag_name;
  assert(release.draft === false && release.prerelease === false && typeof tag === 'string'
    && /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag), 'Expected a stable Zola release');
  const name = `zola-${tag}-x86_64-unknown-linux-gnu.tar.gz`;
  const assets = release.assets.filter(asset => asset.name === name);
  assert.equal(assets.length, 1, 'Expected one Linux x86-64 Zola archive');
  const asset = assets[0]!;
  const url = `https://github.com/getzola/zola/releases/download/${tag}/${name}`;
  assert(asset.state === 'uploaded' && asset.browser_download_url === url, 'Unexpected Zola archive');
  assert(/^sha256:[0-9a-f]{64}$/.test(asset.digest), 'Missing Zola SHA-256 digest');
  const archive = await fetcher(url, { signal: AbortSignal.timeout(120_000) });
  assert(archive.ok && archive.url.startsWith('https://'), 'Zola HTTPS download failed');
  const bytes = new Uint8Array(await archive.arrayBuffer());
  assert(bytes.length && `sha256:${createHash('sha256').update(bytes).digest('hex')}` === asset.digest,
    'Zola download does not match the official digest');
  return { version: tag.slice(1), bytes, digest: asset.digest };
}

async function main() {
  const { version, bytes, digest } = await verifiedZola();
  await writeFile('zola.tar.gz', bytes, { flag: 'wx' });
  console.error(`Resolved official Zola ${version} (${digest})`);
  console.log(version);
}

if (basename(process.argv[1] ?? '') === 'zola.mts') {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
