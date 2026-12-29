import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

export type GitHubRead = (url: URL, accept: string) => Promise<Response>;

// Read-only API access for published releases and documentation delivery.
export function githubAPI(environment = process.env, request?: GitHubRead) {
  const repository = environment.GITHUB_REPOSITORY ?? '';
  assert(/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(repository), 'Invalid GitHub repository');
  const token = environment.GH_TOKEN || environment.GITHUB_TOKEN;
  assert(token, 'The built-in GitHub token is required');
  assert(!environment.GITHUB_API_URL || environment.GITHUB_API_URL === 'https://api.github.com', 'Only the GitHub.com API is supported');
  const root = `https://api.github.com/repos/${repository}`;
  const read: GitHubRead = request ?? (async (url, accept) => {
    const { stdout } = await promisify(execFile)('gh', [
      'api', '--method', 'GET', '--hostname', 'github.com', url.pathname.slice(1) + url.search,
      '-H', `Accept: ${accept}`, '-H', 'X-GitHub-Api-Version: 2022-11-28',
    ], { env: { ...environment, GH_TOKEN: token }, encoding: 'buffer', timeout: 30_000, maxBuffer: 16 * 1024 * 1024 });
    return new Response(new Uint8Array(stdout));
  });
  function url(suffix: string) {
    assert(suffix.startsWith('/') && !suffix.includes('..'), 'Invalid repository API path');
    const result = new URL(`${root}${suffix}`);
    assert(result.origin === 'https://api.github.com' && result.pathname.startsWith(`/repos/${repository}/`), 'API path escapes repository');
    return result;
  }
  async function response(suffix: string, accept?: string) {
    const result = await read(url(suffix), accept ?? 'application/vnd.github+json');
    assert(result.ok, `GitHub API request failed: GET ${suffix} (HTTP ${result.status})`);
    return result;
  }
  return {
    repository,
    async json<T = unknown>(suffix: string): Promise<T> {
      const result = await response(suffix);
      return await result.json() as T;
    },
    async bytes(suffix: string) {
      const result = await response(suffix, 'application/octet-stream');
      return new Uint8Array(await result.arrayBuffer());
    },
  };
}
