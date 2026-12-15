import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { verifiedZola } from '../../tools/zola.mts';

function fixture() {
  const tag = 'v1.23.4';
  const name = `zola-${tag}-x86_64-unknown-linux-gnu.tar.gz`;
  const url = `https://github.com/getzola/zola/releases/download/${tag}/${name}`;
  const digest = `sha256:${createHash('sha256').update('archive').digest('hex')}`;
  const asset = { name, state: 'uploaded', digest, browser_download_url: url };
  const release = { tag_name: tag, draft: false, prerelease: false, assets: [asset] };
  const requests: string[] = [];
  const fetcher: typeof fetch = async input => {
    requests.push(String(input));
    if (requests.length === 1) {
      expect(input).toBe('https://api.github.com/repos/getzola/zola/releases/latest');
      return Response.json(release);
    }
    expect(input).toBe(url);
    return Object.defineProperty(new Response('archive'), 'url', { value: url });
  };
  return { asset, release, fetcher, requests, digest };
}

test('Zola resolves the official stable Linux asset and verifies its bytes', async () => {
  const { fetcher, digest } = fixture();
  await expect(verifiedZola(fetcher)).resolves.toEqual({ version: '1.23.4', digest, bytes: new TextEncoder().encode('archive') });
});

test('Zola refuses unstable versions, ambiguous archives and missing integrity metadata before download', async () => {
  const { asset } = fixture();
  for (const change of [
    { draft: true }, { prerelease: true }, { tag_name: 'v1.23.4-beta' }, { tag_name: '../other' },
    { assets: [] }, { assets: [asset, asset] }, { assets: [{ ...asset, browser_download_url: 'https://example.test/other' }] },
    { assets: [{ ...asset, digest: null }] }, { assets: [{ ...asset, digest: 'sha256:abc' }] },
    { assets: [{ ...asset, state: 'new' }] },
  ]) {
    const { fetcher, release, requests } = fixture();
    Object.assign(release, change);
    await expect(verifiedZola(fetcher)).rejects.toThrow();
    expect(requests).toHaveLength(1);
  }
});

test('Zola rejects digest mismatches and API errors without a fallback', async () => {
  const { asset, fetcher } = fixture();
  asset.digest = `sha256:${'0'.repeat(64)}`;
  await expect(verifiedZola(fetcher)).rejects.toThrow(/official digest/);
  await expect(verifiedZola(async () => new Response(null, { status: 503 }))).rejects.toThrow(/503/);
});
