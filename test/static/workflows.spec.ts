import { expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { repository, runNative, shellPath, test } from '../helpers/shell.js';

const workflow = (name: string) => readFileSync(join(repository, '.github/workflows', name + '.yml'), 'utf8');

const commit = 'a'.repeat(40);
const manifest = 'c'.repeat(64);
const attemptURL = 'https://github.com/example/framework/actions/runs/99/attempts/2';
const profiles = {
  standard: { DISTRIBUTION: 'skipped', BROWSER: 'success', PLATFORM: 'skipped', VISUAL: 'skipped' },
  compatibility: { DISTRIBUTION: 'success', BROWSER: 'skipped', PLATFORM: 'success', VISUAL: 'skipped' },
  extended: { DISTRIBUTION: 'success', BROWSER: 'success', PLATFORM: 'success', VISUAL: 'success' },
};

function gate(checkout: string, profile: keyof typeof profiles, changes: NodeJS.ProcessEnv = {}) {
  const output = join(checkout, 'output');
  writeFileSync(output, '');
  const env = {
    ...process.env, PROFILE: profile, GITHUB_REF_TYPE: 'branch', GITHUB_EVENT_NAME: 'workflow_dispatch',
    GITHUB_SERVER_URL: 'https://github.com', GITHUB_REPOSITORY: 'example/framework',
    GITHUB_RUN_ID: '99', GITHUB_RUN_ATTEMPT: '2', GITHUB_SHA: commit, EXPECTED_SHA: commit,
    GITHUB_OUTPUT: shellPath(output), GITHUB_STEP_SUMMARY: shellPath(join(checkout, 'summary')),
    STATIC: 'success', DOCS: 'success', ...profiles[profile],
    MANIFEST: profile === 'standard' ? '' : manifest, COMPARED_ATTEMPT: profile === 'standard' ? '' : '2',
    VALIDATION_URL: attemptURL, ...changes,
  };
  const { status } = runNative('tools/validation-gates.sh', [], { env });
  return { status, outputs: readFileSync(output, 'utf8') };
}

const rejected = { status: 1, outputs: '' };
const authorized = { status: 0, outputs: `manifest_sha256=${manifest}\nvalidated_sha=${commit}\nvalidation_url=${attemptURL}\n` };
for (const profile of ['standard', 'compatibility', 'extended'] as const) {
  test(`${profile} requires exactly its selected jobs and skips`, ({ checkout }) => {
    expect(gate(checkout, profile)).toEqual(profile === 'extended' ? authorized : { status: 0, outputs: '' });
    for (const [job, expected] of Object.entries({ STATIC: 'success', DOCS: 'success', ...profiles[profile] })) {
      for (const outcome of ['success', 'failure', 'cancelled', 'skipped', '']) {
        if (outcome !== expected) {
          expect(gate(checkout, profile, { [job]: outcome }), `${job}=${outcome}`).toEqual(rejected);
        }
      }
    }
    const tag = { GITHUB_EVENT_NAME: 'push', GITHUB_REF_TYPE: 'tag' };
    expect(gate(checkout, profile, tag)).toEqual(profile === 'extended' ? authorized : rejected);
    expect(gate(checkout, profile, { EXPECTED_SHA: 'b'.repeat(40) })).toEqual(rejected);
  });
}

test('reduced profiles cannot authorize releases or substitute for an extended attempt', ({ checkout }) => {
  for (const event of ['pull_request', 'push']) {
    expect(gate(checkout, 'standard', { GITHUB_EVENT_NAME: event })).toEqual({ status: 0, outputs: '' });
    expect(gate(checkout, 'compatibility', { GITHUB_EVENT_NAME: event })).toEqual(rejected);
  }
  for (const profile of ['standard', 'compatibility'] as const) {
    expect(gate(checkout, profile, { GITHUB_REF_TYPE: 'tag' })).toEqual(rejected);
    expect(gate(checkout, 'extended', { PROFILE: profile })).toEqual(rejected);
  }
  expect(gate(checkout, 'standard', { MANIFEST: manifest, COMPARED_ATTEMPT: '2' })).toEqual(rejected);
  expect(gate(checkout, 'standard', { PROFILE: 'unknown' })).toEqual(rejected);
});

test('comparison must supply a valid digest from this attempt before acceptance', ({ checkout }) => {
  for (const profile of ['compatibility', 'extended'] as const) {
    for (const change of [{ MANIFEST: '' }, { MANIFEST: manifest.slice(1) }, { MANIFEST: 'g'.repeat(64) },
      { MANIFEST: manifest.toUpperCase() }, { COMPARED_ATTEMPT: '' }, { COMPARED_ATTEMPT: '1' }]) {
      expect(gate(checkout, profile, change), `${profile} ${JSON.stringify(change)}`).toEqual(rejected);
    }
  }
  const uppercase = commit.toUpperCase();
  for (const change of [{ EXPECTED_SHA: uppercase, GITHUB_SHA: uppercase },
    { EXPECTED_SHA: '' }, { VALIDATION_URL: '' }, { VALIDATION_URL: attemptURL.slice(0, -1) + '1' },
    { GITHUB_RUN_ID: '98' }, { GITHUB_SHA: 'b'.repeat(40) }]) {
    expect(gate(checkout, 'extended', change), JSON.stringify(change)).toEqual(rejected);
  }
});

test('native profiles keep Linux and platform jobs separate and force the extended tag contract', () => {
  const ci = workflow('ci');
  expect(ci).toContain('options: [standard, compatibility, extended]');
  expect(ci).toContain('default: standard');
  expect(ci).toContain("PROFILE: ${{ inputs.source_sha && 'extended' || inputs.profile || 'standard' }}");
  expect(ci).not.toMatch(/^ +(schedule|paths|paths-ignore):/m);
  expect(ci).toContain("cancel-in-progress: ${{ github.event_name == 'pull_request' && !inputs.source_sha }}");
  expect(workflow('release')).toContain('source_sha: ${{ needs.validate.outputs.commit }}');
  const job = (id: string) => ci.split(`\n  ${id}:\n`)[1]!.split(/^  [a-z-]+:$/m)[0]!;
  const portable = "inputs.source_sha || inputs.profile == 'compatibility' || inputs.profile == 'extended'";
  expect(job('static')).toContain(`fromJSON((${portable})`);
  expect(job('static')).toContain(`'["ubuntu-24.04", "windows-2025", "macos-26"]' || '["ubuntu-24.04"]'`);
  expect(job('distribution-equivalence')).toContain('if: &cross-platform');
  expect(job('distribution-equivalence')).toContain(portable);
  expect(job('distribution-equivalence')).toContain('compared_attempt=$GITHUB_RUN_ATTEMPT');
  expect(job('browser')).toContain("inputs.source_sha || inputs.profile != 'compatibility'");
  expect(job('browser').match(/project: (\S+)/g)).toEqual(['project: chromium', 'project: firefox', 'project: webkit']);
  expect(job('platform')).toContain('if: *cross-platform');
  expect(job('platform')).toContain('steps: *browser-steps');
  expect(job('platform').match(/project: (\S+)/g)).toEqual(['project: edge', 'project: webkit-macos']);
  expect(job('visual')).toContain("inputs.source_sha || inputs.profile == 'extended'");
  expect(job('visual')).toContain('project: [chromium, firefox, webkit]');
  expect(job('static')).toContain('name: Static and distribution / ${{ matrix.os }}');
  expect(job('browser')).toContain('name: &browser-name Functional ${{ matrix.label }} / ${{ matrix.os }}');
  expect(job('platform')).toContain('name: *browser-name');
  expect(job('platform')).toContain('label: Playwright WebKit platform');
  expect(job('validation-gates')).toContain('name: Required automated validation');
  expect(job('validation-gates')).toContain('if: always()');
  expect(job('validation-gates')).toContain('needs: [static, docs, distribution-equivalence, browser, platform, visual]');
  for (const id of ['static', 'docs', 'distribution-equivalence', 'browser', 'platform', 'visual']) {
    expect(job('validation-gates')).toContain(`needs.${id}.result`);
  }
});

test('release writes and production deployment depend on their respective verification jobs', () => {
  const ci = workflow('ci');
  const release = workflow('release');
  const docs = workflow('docs');
  for (const source of [ci, release, docs]) {
    expect(source).not.toContain('continue-on-error');
    for (const [, action] of source.matchAll(/uses: (\S+)/g)) {
      if (!action!.startsWith('./')) expect(action).toMatch(/^(?:actions\/[\w-]+|Azure\/static-web-apps-deploy)@[0-9a-f]{40}$/);
    }
  }
  expect(ci).toContain('run: sh tools/validation-gates.sh');
  expect(release).not.toMatch(/workflow_dispatch|pages: write|npm ci/);
  const [readOnly, draft] = release.split('\n  draft:');
  expect(readOnly).not.toContain('contents: write');
  expect(draft).toContain('needs: [validate, checks]');
  expect(draft).not.toContain('always()');
  expect(draft).not.toMatch(/actions\/checkout|setup-node|\bnode\b|--clobber|--draft=false|draft=false/);
  expect(draft).toContain('gh release create "$TAG" --verify-tag --target "$GITHUB_SHA" --draft');
  expect(draft).toContain('-F draft=true');
  expect(draft).toContain('digest-mismatch: error');
  expect(draft).toContain('distribution-${{ github.run_attempt }}-ubuntu-24.04');
  expect(release.match(/run: \*authorize/g)).toHaveLength(2);
  expect(docs).toContain('types: [published]');
  expect(docs).not.toMatch(/workflow_call|contents: write|pages: (read|write)|id-token: write|github-pages|actions\/(configure-pages|upload-pages-artifact|deploy-pages)@/);
  expect(docs).not.toMatch(/push:|pull_request|: write|inputs:|workflow run|relay:/);
});

test('only stable publication or input-free main recovery builds the Latest tag', () => {
  const docs = workflow('docs');
  expect(docs).toContain('workflow_dispatch:');
  expect(docs).toContain("github.event.release.prerelease == false");
  expect(docs).toContain("github.event.release.draft == false");
  expect(docs).toContain("github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main'");
  expect(docs).toMatch(/cancel-in-progress: false\s+queue: max/);
  const [build, deploy] = docs.split('\n  deploy-azure:');
  expect(build).toContain('EVENT_ID: ${{ github.event.release.id }}');
  expect(build).toContain('(.id | tostring) == $id');
  expect(build).toContain('.immutable == true and .draft == false and .prerelease == false');
  expect(build).toContain('ref: refs/tags/${{ steps.latest.outputs.tag }}');
  expect(build).toMatch(/gh release verify [^\n]+[\s\S]*gh release download[\s\S]*gh release verify-asset[\s\S]*sha256sum --strict --check[\s\S]*zola --root docs check[\s\S]*zola --root docs build[\s\S]*npm run test:docs -- --project=chromium[\s\S]*actions\/upload-artifact@/);
  expect(build).toContain('path: docs/public');
  expect(build).toContain('DOCS_OUTPUT: ${{ github.workspace }}/docs/public');
  expect(build).toContain('DOCS_BASE_PATH: /');
  expect(build).toContain('DOCS_CSS_REFERENCE: ${{ github.workspace }}/distribution/declass.min.css');
  expect(build).toContain('gh release verify-asset "$TAG" "$file"');
  expect(build).toContain('for file in declass.css declass.min.css LICENSE SHA256SUMS');
  expect(deploy).toContain('production_branch: ${{ github.ref_name }}');
  expect(build).not.toMatch(/secrets\.|npm run docs:build|npm run build/);
  expect(deploy).toContain('needs: production-build');
  expect(deploy).toContain('RELEASE_ID: ${{ needs.production-build.outputs.release_id }}');
  expect(deploy).toContain('(.id | tostring) == $id');
  expect(deploy).not.toMatch(/: write|id-token|repo_token|always\(\)|npm ci/);
  expect(deploy).toMatch(/artifact-ids: \$\{\{ needs\.production-build\.outputs\.artifact_id \}\}[\s\S]*digest-mismatch: error[\s\S]*releases\/latest[\s\S]*Azure\/static-web-apps-deploy@[0-9a-f]{40}[\s\S]*skip_app_build: true[\s\S]*sha256sum -c -/);
  expect(deploy).toContain('app_location: candidate');
  expect(deploy).toContain('environment:\n      name: documentation-production');
  expect(deploy).toContain('needs.production-build.outputs.css_sha256');
  expect(deploy).toContain('curl --fail');
  expect(deploy).not.toContain('continue-on-error');
  expect(deploy).not.toMatch(/checkout@|setup-node|deployments:|DOCS_DEPLOYMENT_BASELINE|DOCS_SWA_URL/);
  expect(deploy).toContain('api_location: \'\'');
});

test('public CI can share only the distribution and allowlisted documentation', () => {
  const uploads = workflow('ci').split(/^      - /m).filter(step => step.includes('uses: actions/upload-artifact@'));
  const visible = uploads.filter(step => !step.includes('github.event.repository.private == true'));
  expect(visible).toHaveLength(2);
  const files = visible.map(step => step.match(/path: \|\n((?: {12}[^\n]+\n)+)/)?.[1]?.trim().split(/\s+/));
  expect(files[0]).toEqual(['build/declass.css', 'build/declass.min.css', 'build/LICENSE', 'build/SHA256SUMS']);
  expect(files[1]).toEqual([
    'docs/public/**/index.html', 'docs/public/404.html', 'docs/public/.nojekyll',
    'docs/public/robots.txt', 'docs/public/sitemap.xml', 'docs/public/favicon.svg', 'docs/public/site.css',
    'docs/public/example-navigation.css',
    'docs/public/assets/declass.css', 'docs/public/assets/declass.min.css', 'docs/public/assets/LICENSE',
    '!docs/public/**/playwright-report/**', '!docs/public/**/test-results/**', '!docs/public/**/visual-candidates/**',
  ]);
});
