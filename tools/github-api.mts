import assert from 'node:assert/strict';

// Read-only API access for published releases and documentation delivery.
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
  async function response(suffix: string, accept?: string) {
    const result = await fetcher(url(suffix), {
      headers: { ...headers, ...(accept ? { Accept: accept } : {}) },
      signal: AbortSignal.timeout(30_000),
    });
    assert(result.ok, `GitHub API request failed: GET ${suffix} (HTTP ${result.status})`);
    return result;
  }
  return {
    repository,
    async *releases(): AsyncGenerator<unknown> {
      let lastPage: number | undefined;
      for (let page = 1; ; page++) {
        const result = await response(`/releases?per_page=100&page=${page}`);
        assert.equal(result.status, 200, `Unexpected status for GitHub release inventory page ${page}`);
        const releases: unknown = await result.json();
        assert(Array.isArray(releases) && releases.length <= 100 && (page === 1 || releases.length > 0),
          `Invalid or incomplete GitHub release inventory on page ${page}`);
        const links = new Map<string, number>();
        const header = result.headers.get('link');
        for (const link of header === null ? [] : header.split(',')) {
          const match = /^<([^<>]+)>;\s*rel="(prev|next|first|last)"$/.exec(link.trim());
          assert(match, 'Invalid GitHub release pagination link');
          const [, address, relation] = match;
          const target = new URL(address);
          const pages = target.searchParams.getAll('page');
          const sizes = target.searchParams.getAll('per_page');
          const linkedPage = Number(pages[0]);
          assert(target.origin === 'https://api.github.com'
            && (target.pathname.toLowerCase() === `/repos/${repository.toLowerCase()}/releases`
              || /^\/repositories\/[1-9][0-9]*\/releases$/.test(target.pathname))
            && !target.username && !target.password && !target.hash
            && sizes.length === 1 && sizes[0] === '100' && target.searchParams.size === 2
            && pages.length === 1 && Number.isSafeInteger(linkedPage) && linkedPage > 0
            && String(linkedPage) === pages[0] && !links.has(relation),
          'Invalid or ambiguous GitHub release pagination link');
          links.set(relation, linkedPage);
        }
        const declaredLast = links.get('last');
        if (declaredLast !== undefined) {
          assert(lastPage === undefined || lastPage === declaredLast, 'GitHub release inventory changed during pagination');
          lastPage = declaredLast;
        }
        const next = links.get('next');
        assert(next === undefined || (next === page + 1 && releases.length > 0),
          'Invalid next page in the GitHub release inventory');
        assert(lastPage === undefined || (next === undefined ? page === lastPage : next <= lastPage),
          'Incomplete GitHub release inventory');
        yield* releases;
        if (next === undefined) return;
        // Request the next page through the same repository endpoint, never a URL from a header.
      }
    },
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
