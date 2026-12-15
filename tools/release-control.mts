import assert from 'node:assert/strict';
import { githubAPI } from './github-api.mts';
import { parseReleaseTag, type ReleaseTarget } from './release-policy.mts';

export function targetFromEnvironment(environment = process.env): ReleaseTarget {
  const tag = parseReleaseTag(environment.RELEASE_TAG ?? '');
  const commit = environment.EXPECTED_COMMIT ?? '';
  const tagObject = environment.RELEASE_TAG_OBJECT ?? '';
  assert(/^[0-9a-f]{40}$/.test(commit) && /^[0-9a-f]{40}$/.test(tagObject), 'Complete commit and tag object SHAs are required');
  assert.notEqual(tagObject, commit, 'A signed annotated tag is required');
  return { ...tag, commit, tagObject };
}

export function runURL(environment = process.env) {
  assert(/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(environment.GITHUB_REPOSITORY ?? ''), 'A GitHub repository is required');
  assert(/^[1-9][0-9]*$/.test(environment.GITHUB_RUN_ID ?? ''), 'A workflow run ID is required');
  assert(/^[1-9][0-9]*$/.test(environment.GITHUB_RUN_ATTEMPT ?? ''), 'A workflow attempt is required');
  return `https://github.com/${environment.GITHUB_REPOSITORY}/actions/runs/${environment.GITHUB_RUN_ID}/attempts/${environment.GITHUB_RUN_ATTEMPT}`;
}

export async function assertSignedTag(api: ReturnType<typeof githubAPI>, target: ReleaseTarget) {
  const ref = await api.json<{ object: { type: string; sha: string } }>(`/git/ref/tags/${target.tag}`);
  assert.equal(ref?.object.sha, target.tagObject, 'Remote release tag changed after validation');
  assert.equal(ref.object.type, 'tag', 'A signed annotated tag is required');
  const tag = await api.json<{
    sha: string; tag: string; object: { type: string; sha: string };
    verification: { verified: boolean; reason: string; signature: string | null };
  }>(`/git/tags/${target.tagObject}`);
  assert(tag && tag.sha === target.tagObject && tag.tag === target.tag, 'Signed tag identity mismatch');
  assert(tag.object.type === 'commit' && tag.object.sha === target.commit, 'Tag must directly sign the release commit');
  const signature = tag.verification;
  assert(signature?.verified === true && signature.reason === 'valid' && signature.signature?.trim(),
    'GitHub must verify the annotated tag signature');
}

export async function assertMaintainer(api: ReturnType<typeof githubAPI>, environment = process.env) {
  for (const actor of new Set([environment.GITHUB_ACTOR, environment.GITHUB_TRIGGERING_ACTOR || environment.GITHUB_ACTOR])) {
    assert(actor && /^[A-Za-z0-9-]+$/.test(actor), 'A human maintainer login is required');
    const permission = await api.json<{ permission: string; role_name: string; user: { type: string } }>(`/collaborators/${actor}/permission`);
    assert(permission?.user.type === 'User' && (permission.permission === 'admin' || permission.role_name === 'maintain'),
      'Workflow and rerun actors must be human repository admins or maintainers');
  }
}
