import { expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { repository, runNative, shellPath, test } from '../helpers/shell.js';

const workflow = (name: string) => readFileSync(join(repository, '.github/workflows', name + '.yml'), 'utf8');

test('only a successful extended matrix can emit release evidence for a tag', ({ checkout }) => {
  const output = join(checkout, 'output');
  const env = {
    ...process.env, PROFILE: 'extended', GITHUB_REF_TYPE: 'tag',
    STATIC: 'success', DOCS: 'success', DISTRIBUTION: 'success', BROWSER: 'success', VISUAL: 'success',
    GITHUB_OUTPUT: shellPath(output), GITHUB_STEP_SUMMARY: shellPath(join(checkout, 'summary')),
    EXPECTED_SHA: 'a'.repeat(40), MANIFEST: 'c'.repeat(64), VALIDATION_URL: 'https://example.test/attempts/1',
  };
  const gate = (changes: NodeJS.ProcessEnv) => {
    writeFileSync(output, '');
    const { status } = runNative('tools/validation-gates.sh', [], { env: { ...env, ...changes } });
    return { status, outputs: readFileSync(output, 'utf8') };
  };
  expect(gate({})).toEqual({ status: 0, outputs:
    `manifest_sha256=${env.MANIFEST}\nvalidated_sha=${env.EXPECTED_SHA}\nvalidation_url=${env.VALIDATION_URL}\n` });
  for (const job of ['STATIC', 'DOCS', 'DISTRIBUTION', 'BROWSER', 'VISUAL']) {
    for (const outcome of ['failure', 'skipped', 'cancelled', '']) {
      expect(gate({ [job]: outcome })).toEqual({ status: 1, outputs: '' });
    }
  }
  for (const change of [{ PROFILE: 'functional' }, { PROFILE: 'unknown' }, { MANIFEST: '' }, { MANIFEST: 'z'.repeat(64) }]) {
    expect(gate(change)).toEqual({ status: 1, outputs: '' });
  }
  expect(gate({ GITHUB_REF_TYPE: 'branch', PROFILE: 'functional', VISUAL: 'skipped' }).status).toBe(0);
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
  expect(ci).toContain("inputs.source_sha && 'extended'");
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
  const [notification, relay] = docs.split('\n  relay:');
  expect(notification).not.toContain(': write');
  expect(notification).toContain("github.event.release.prerelease == false");
  expect(notification).toContain("collaborators/$GITHUB_ACTOR/permission");
  expect(relay).toMatch(/needs: stable-notification[\s\S]*actions: write[\s\S]*--ref main/);
  expect(docs.match(/: write/g)).toHaveLength(1);
  expect(notification).not.toMatch(/checkout@|npm ci|setup-node|docs:build/);
  expect(relay!.split('\n  production-build:')[0]).not.toMatch(/checkout@|uses:|secrets\./);
});

test('Azure publication requires a fresh main run with its validated artifact and no bootstrap override', () => {
  const docs = workflow('docs');
  expect(docs).toMatch(/push:\s+branches: \[main\][\s\S]*docs\/content\/\*\*[\s\S]*!docs\/static\/assets\/\*\*/);
  expect(docs).toMatch(/cancel-in-progress: false\s+queue: max/);
  expect(docs).toMatch(/relay:\s+name:[^\n]+\s+if:[^\n]+run_attempt == 1\s+needs: stable-notification[\s\S]*actions: write[\s\S]*gh workflow run docs\.yml --repo "\$GITHUB_REPOSITORY" --ref main/);
  expect(docs).not.toContain('pull_request');
  const [build, deploy] = docs.split('\n  deploy-azure:');
  expect(build).toMatch(/branches\/main[\s\S]*git diff --quiet[\s\S]*github-actions\[bot\][\s\S]*npm run docs:build:production[\s\S]*actions\/upload-artifact@/);
  expect(build).toContain('path: build/docs-production/site');
  expect(build).toContain('publish=false');
  expect(build).toContain('git diff --quiet "$BEFORE" "$GITHUB_SHA"');
  expect(build).toContain(`test "$GITHUB_ACTOR" = 'github-actions[bot]'`);
  for (const control of ['tools/release-policy.mts', 'tools/verify-release.mts', '.github/workflows/docs.yml',
    'docs/production.mts', 'test/browser/docs.spec.ts', '.github/actions/setup-zola/**']) {
    expect(build).toContain(`- '${control}'`);
  }
  expect(build).toContain("github.event_name == 'workflow_dispatch'");
  expect(build).toContain("github.ref == 'refs/heads/main'");
  expect(build).not.toContain('secrets.AZURE_STATIC_WEB_APPS_API_TOKEN');
  expect(deploy).toContain("if: ${{ github.ref == 'refs/heads/main' && github.run_attempt == 1 && needs.production-build.outputs.publish == 'true' && needs.production-build.outputs.artifact_id != '' }}");
  expect(deploy).toContain('needs: production-build');
  expect(docs).not.toMatch(/DOCS_BOOTSTRAP_COMMIT|inputs\.tag|^ {6}tag:\s*$/m);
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
