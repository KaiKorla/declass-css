import assert from 'node:assert/strict';

type RequestOptions = { method?: string; body?: unknown };

// Repository-scoped API access. Tokens stay in request headers, never files/logs.
export function githubAPI(environment = process.env, fetcher: typeof fetch = fetch) {
  const repository = environment.GITHUB_REPOSITORY ?? '';
  assert(/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(repository), 'Invalid GitHub repository');
  const token = environment.GH_TOKEN || environment.GITHUB_TOKEN;
  assert(token, 'The built-in GitHub token is required');
  assert(!environment.GITHUB_API_URL || environment.GITHUB_API_URL === 'https://api.github.com', 'Only the GitHub.com API is supported');
  const root = `https://api.github.com/repos/${repository}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  function url(suffix: string) {
    assert(suffix.startsWith('/') && !suffix.includes('..'), 'Invalid repository API path');
    const result = new URL(`${root}${suffix}`);
    assert(result.origin === 'https://api.github.com' && result.pathname.startsWith(`/repos/${repository}/`), 'API path escapes repository');
    return result;
  }
  async function response(suffix: string, options: RequestOptions = {}, accept?: string) {
    const result = await fetcher(url(suffix), {
      method: options.method ?? 'GET',
      headers: { ...headers, ...(accept ? { Accept: accept } : {}), ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      signal: AbortSignal.timeout(30_000),
    });
    assert(result.ok, `GitHub API request failed: ${options.method ?? 'GET'} ${suffix} (HTTP ${result.status})`);
    return result;
  }
  return {
    repository,
    async json<T = unknown>(suffix: string, options: RequestOptions = {}): Promise<T> {
      const result = await response(suffix, options);
      return await result.json() as T;
    },
    async bytes(suffix: string) {
      const result = await response(suffix, {}, 'application/octet-stream');
      return new Uint8Array(await result.arrayBuffer());
    },
    async upload(uploadURL: string, name: string, bytes: Uint8Array) {
      assert(['declass.css', 'declass.min.css', 'LICENSE', 'SHA256SUMS'].includes(name), 'Unexpected release asset name');
      const target = new URL(uploadURL.split('{')[0]!);
      assert(target.origin === 'https://uploads.github.com' && new RegExp(`^/repos/${repository.replaceAll('.', '\\.')}/releases/[0-9]+/assets$`).test(target.pathname), 'Invalid release upload URL');
      target.searchParams.set('name', name);
      const result = await fetcher(target, {
        method: 'POST', headers: { ...headers, 'Content-Type': name.endsWith('.css') ? 'text/css' : 'text/plain' },
        body: new Uint8Array(bytes), signal: AbortSignal.timeout(30_000),
      });
      assert(result.ok, `GitHub asset upload failed for ${name} (HTTP ${result.status})`);
      return await result.json() as { id: number; name: string; state: string; size: number; digest?: string };
    },
  };
}
