import assert from 'node:assert/strict';
import { appendFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { githubAPI } from './github-api.mts';
import { assertMaintainer, assertSignedTag } from './release-control.mts';
import { git, resolveReleaseTag } from './release-policy.mts';

export async function releasePreflight(environment = process.env, fetcher: typeof fetch = fetch, cwd = process.cwd()) {
  const tag = environment.RELEASE_TAG ?? '';
  assert.equal(environment.GITHUB_EVENT_NAME, 'push');
  assert.equal(environment.GITHUB_REF, `refs/tags/${tag}`);
  const target = resolveReleaseTag(tag, { cwd, expectedCommit: environment.GITHUB_SHA ?? '' });
  assert(environment.PUSH_AFTER === target.tagObject || environment.PUSH_AFTER === target.commit,
    'Push does not identify this release');
  const control = git(['rev-parse', 'HEAD'], cwd);
  assert.equal(control, git(['rev-parse', 'refs/remotes/origin/main'], cwd), 'Require trusted main controls');
  git(['diff', '--exit-code', '--quiet', target.commit, control, '--', '.github/workflows/', 'tools/validation-gates.sh', 'LICENSE'], cwd);
  assert(git(['show', `${target.commit}:LICENSE`], cwd), 'The release must include LICENSE');
  const api = githubAPI(environment, fetcher);
  await assertMaintainer(api, environment);
  await assertSignedTag(api, target);
  if (environment.GITHUB_OUTPUT) await appendFile(environment.GITHUB_OUTPUT,
    `tag=${tag}\ncommit=${target.commit}\ntag_object=${target.tagObject}\ncontrol=${control}\n`);
  return target;
}

if (basename(process.argv[1] ?? '') === 'release-preflight.mts') {
  releasePreflight().catch(error => { console.error(error instanceof Error ? error.message : 'Release preflight failed'); process.exitCode = 1; });
}
