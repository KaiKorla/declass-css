import { expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { repository, shell, test } from '../helpers/shell.js';

// Exercise the workflow's Bash directly in disposable checkouts. Never call a live GitHub CLI.
const source = readFileSync(join(repository, '.github/workflows/release.yml'), 'utf8');
function step(label: string) {
  const block = source.split('      - name: ' + label)[1]?.split(/^      - /m)[0];
  const script = block?.match(/^        run: (?:&authorize )?\|\n((?:          .*\n)+)/m)?.[1];
  if (!script) throw new Error('Missing release step ' + label);
  return script.replace(/^          /gm, '');
}

function expectExit(cwd: string, script: string, changes: NodeJS.ProcessEnv = {}) {
  const result = spawnSync(shell, ['-c', 'exec bash -exo pipefail'], {
    cwd, encoding: 'utf8', timeout: 10_000, input: 'gh() { exit 98; }\n' + script,
    env: { ...process.env, GH_TOKEN: '', GITHUB_TOKEN: '', GITHUB_OUTPUT: 'outputs', TAG: 'v1.2.3',
      GITHUB_SHA: 'a'.repeat(40), OBJECT: 'b'.repeat(40), GITHUB_ACTOR: 'owner', TRIGGER: 'reviewer', ...changes },
  });
  const output = `stdout:\n${result.stdout}\nstderr:\n${result.stderr}`;
  if (result.error) throw new Error(output, { cause: result.error });
  return expect(result.status, output);
}

test('the native tag gate binds the push to an annotated main ancestor and unchanged controls', ({ checkout }) => {
  const git = (...args: string[]) => {
    const result = spawnSync('git', args, { cwd: checkout, encoding: 'utf8' });
    expect(result.status, result.stdout + result.stderr).toBe(0);
    return result.stdout.trim();
  };
  git('init', '-b', 'main');
  git('config', 'user.name', 'Release fixture');
  git('config', 'user.email', 'release@example.test');
  git('config', 'core.hooksPath', join(checkout, 'unused-hooks'));
  git('config', 'commit.gpgsign', 'false');
  git('config', 'tag.gpgsign', 'false');
  writeFileSync(join(checkout, 'LICENSE'), 'Fixture');
  git('add', 'LICENSE');
  git('commit', '-m', 'Fixture');
  const sha = git('rev-parse', 'HEAD');
  git('update-ref', 'refs/remotes/origin/main', sha);
  git('tag', '-a', 'v1.2.3', '-m', 'Fixture');
  const object = git('rev-parse', 'refs/tags/v1.2.3');
  const check = (env = {}) => expectExit(checkout, step('Bind the event'), {
    GITHUB_SHA: sha, GITHUB_REF: 'refs/tags/v1.2.3', AFTER: object, ...env,
  });
  check().toBe(0);
  expect(readFileSync(join(checkout, 'outputs'), 'utf8')).toBe(`tag_object=${object}\ncontrol=${sha}\n`);
  check({ AFTER: sha }).toBe(0);
  for (const tag of ['v2.0.0-rc.1', 'v2.0.0-123x']) {
    git('tag', '-a', tag, '-m', 'Preview');
    check({ TAG: tag, GITHUB_REF: 'refs/tags/' + tag, AFTER: sha }).toBe(0);
  }
  for (const tag of ['v1.02.3', 'v1.2.3-rc.01', 'v1.2.3+x']) {
    git('tag', '-a', tag, '-m', 'Invalid version');
    check({ TAG: tag, GITHUB_REF: 'refs/tags/' + tag, AFTER: sha }).toBe(1);
  }
  check({ AFTER: 'e'.repeat(40) }).toBe(1);
  check({ GITHUB_SHA: sha.slice(0, 12) }).toBe(1);
  git('tag', 'v2.0.0');
  check({ TAG: 'v2.0.0', GITHUB_REF: 'refs/tags/v2.0.0', AFTER: sha }).toBe(1);
  writeFileSync(join(checkout, 'LICENSE'), 'New control revision');
  git('commit', '-am', 'Changed control');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  check().toBe(1);
});

test('both actors, the remote tag object and direct signed commit must survive reauthorization', ({ checkout }) => {
  const auth = `
    gh() {
      case "$2" in
        */collaborators/*/permission) test "$2" != "repos/{owner}/{repo}/collaborators/$DENY/permission" && echo true ;;
        */git/ref/*) echo "$REMOTE" ;;
        */git/tags/*) echo "$SIGNED" ;;
        *) exit 99 ;;
      esac
    }
  ` + step('Verify the remote signature');
  const check = (env = {}) => expectExit(checkout, auth, {
    REMOTE: 'b'.repeat(40), SIGNED: `${'b'.repeat(40)} v1.2.3 ${'a'.repeat(40)}`, ...env,
  });
  check().toBe(0);
  for (const change of [{ DENY: 'owner' }, { DENY: 'reviewer' }, { TRIGGER: 'app[bot]' },
    { REMOTE: 'c'.repeat(40) }, { SIGNED: '' }, { SIGNED: 'renamed or retargeted' }]) {
    check(change).toBe(1);
  }
});

test('native checks reject stale attempts and rehashed substitutes before creating a draft', ({ checkout }) => {
  const sha = 'a'.repeat(40);
  const proof = { GITHUB_SERVER_URL: 'https://github.com', GH_REPO: 'example/framework', GITHUB_RUN_ID: '99',
    GITHUB_RUN_ATTEMPT: '2', VALIDATED_SHA: sha, ATTEMPT: '2', CI_URL: 'https://github.com/example/framework/actions/runs/99/attempts/2' };
  const gate = step('Require this attempt');
  expectExit(checkout, gate, proof).toBe(0);
  for (const change of [{ ATTEMPT: '1' }, { VALIDATED_SHA: 'd'.repeat(40) }, { CI_URL: proof.CI_URL.slice(0, -1) + '1' }]) {
    expectExit(checkout, gate, { ...proof, ...change }).toBe(1);
  }
  const prepare = step('Verify the exact distribution');
  const digest = (data: string) => createHash('sha256').update(data).digest('hex');
  function distribution(css: string) {
    const map = { 'declass.css': css, 'declass.min.css': 'body{}', LICENSE: 'Fixture' };
    const manifest = Object.entries(map).map(([name, data]) => {
      writeFileSync(join(checkout, name), data);
      return `${digest(data)}  ${name}\n`;
    }).join('');
    writeFileSync(join(checkout, 'SHA256SUMS'), manifest);
    return digest(manifest);
  }
  const env = { CONTROL: sha, MANIFEST: distribution('body { }') };
  const cli = `
    # Git Bash can print " *file". Hash raw bytes and match Ubuntu's two-space format.
    checksum=(sha256sum)
    command -v sha256sum >/dev/null || checksum=(shasum -a 256)
    sha256sum() { command "\${checksum[@]}" -b "$@" | sed 's/ [*]/  /'; }
    gh() {
      case "$1 $2" in
        "api "*contents/LICENSE*) printf Fixture ;;
        "api --paginate") printf %s "$EXISTING" ;;
        "release create") echo called >> writes; return 0 ;;
        "release view") echo 42 ;;
        *) exit 99 ;;
      esac
    }
  ` + prepare;
  expectExit(checkout, cli, { ...env, EXISTING: '41' }).toBe(1);
  writeFileSync(join(checkout, 'declass.css'), 'tampered');
  expectExit(checkout, cli, env).toBe(1);
  const manifest = distribution('body { color: red }');
  expectExit(checkout, cli, env).toBe(1);
  expectExit(checkout, cli, { ...env, MANIFEST: manifest }).toBe(0);
  expect(readFileSync(join(checkout, 'writes'), 'utf8')).toBe('called\n');
});
