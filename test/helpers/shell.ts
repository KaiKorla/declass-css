import { test as base } from '@playwright/test';
import { spawnSync, type SpawnSyncOptionsWithStringEncoding } from 'node:child_process';
import { cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const repository = resolve(__dirname, '../..');
export const layers = ['tokens', 'themes', 'base', 'typography', 'structure', 'content', 'forms', 'print'];
export const shell = process.env.DECLASS_SH || (process.platform === 'win32' ? 'sh' : '/bin/sh');
export const shellPath = (path: string): string => path.replaceAll('\\', '/');

// This assertion freezes the public source entry, not the build tool's CSS grammar.
// Preserve strings while removing comments so a comment-like filename cannot pass.
function withoutComments(source: string): string {
  let result = '';
  let quote = '';
  for (let index = 0; index < source.length; index++) {
    const character = source[index]!;
    if (quote) {
      result += character;
      if (character === '\\') result += source[++index] ?? '';
      else if (character === quote) quote = '';
    } else if (character === '"' || character === "'") {
      quote = character;
      result += character;
    } else if (character === '/' && source[index + 1] === '*') {
      const end = source.indexOf('*/', index + 2);
      if (end === -1) throw new Error('Unterminated entry comment');
      result += ' ';
      index = end + 1;
    } else result += character;
  }
  if (quote) throw new Error('Unterminated entry string');
  return result;
}

export function sourceContract(root = repository): { status: 0 | 1; detail: string } {
  for (const name of ['semantic', ...layers]) {
    const relative = `src/${name}.css`;
    try {
      if (!lstatSync(join(root, relative)).isFile()) throw new Error('Not a regular file');
      readFileSync(join(root, relative));
    } catch {
      return { status: 1, detail: `${relative} is missing, unreadable or not a regular file` };
    }
  }
  try {
    const source = withoutComments(readFileSync(join(root, 'src/semantic.css'), 'utf8'));
    const declaration = String.raw`\s*@layer\s+${layers.join(String.raw`\s*,\s*`)}\s*;`;
    const imports = layers.map(name => String.raw`\s*@import\s+url\(\s*(?:"${name}\.css"|'${name}\.css')\s*\)\s+layer\(\s*${name}\s*\)\s*;`).join('');
    if (!new RegExp(`^${declaration}${imports}\\s*$`).test(source)) {
      return { status: 1, detail: 'src/semantic.css must declare and import the eight frozen layers in order' };
    }
  } catch {
    return { status: 1, detail: 'src/semantic.css contains an unterminated comment or string' };
  }
  return { status: 0, detail: 'Eight readable local modules establish the frozen named layers in order' };
}

export function runNative(
  script: string,
  args: string[] = [],
  options: Partial<SpawnSyncOptionsWithStringEncoding> = {},
) {
  const result = spawnSync(shell, [shellPath(join(repository, script)), ...args.map(shellPath)], {
    cwd: repository,
    timeout: 15_000,
    ...options,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

export const test = base.extend<{ checkout: string }>({
  checkout: async ({}, use) => {
    const checkout = mkdtempSync(join(tmpdir(), 'declass checkout with spaces-'));
    cpSync(join(repository, 'src'), join(checkout, 'src'), { recursive: true });
    mkdirSync(join(checkout, 'examples'));
    cpSync(join(repository, 'examples/demo.css'), join(checkout, 'examples/demo.css'));
    try {
      await use(checkout);
    } finally {
      rmSync(checkout, { recursive: true, force: true });
    }
  },
});
