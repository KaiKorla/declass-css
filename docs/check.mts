// Validate the generated site and its local links and assets.
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { basename, resolve, relative, sep } from 'node:path';
import { assertLicensedCSS } from '../tools/license-css.mts';
import { assertAssetChecksums, releaseContentNames } from '../tools/release-policy.mts';

async function htmlFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory()
    ? htmlFiles(resolve(directory, entry.name)) : entry.name.endsWith('.html')
      ? [resolve(directory, entry.name)] : []))).flat();
}
export async function checkDocumentation(outputDirectory: string, production?: { baseURL: URL; checksums: string }) {
  const output = resolve(outputDirectory);
  const pages = await htmlFiles(output);
  const html = new Map(await Promise.all(pages.map(async path => [path, await readFile(path, 'utf8')] as const)));
  const home = html.get(resolve(output, 'index.html'))!;
  const canonical = /<link\s+rel="canonical"\s+href="([^"]+)"/.exec(home)?.[1];
  assert(canonical, 'The landing page must identify its canonical base URL');
  const base = new URL(canonical);
  assert(base.pathname.endsWith('/'), 'The documentation base path must end in /');
  if (production) assert.equal(base.href, production.baseURL.href, 'Incorrect production base URL');
  let links = 0;
  for (const [path, body] of html) {
    const pagePath = relative(output, path).split(sep).join('/').replace(/index\.html$/, '');
    const pageURL = new URL(pagePath, base);
    if (production && pagePath !== '404.html') {
      const canonicalURL = /<link\s+rel="canonical"\s+href="([^"]+)"/.exec(body)?.[1];
      assert.equal(canonicalURL, pageURL.href, `${pagePath}: incorrect canonical URL`);
    }
    assert(!/<script\b|\son[a-z]+\s*=|javascript:/i.test(body), `${pagePath}: runtime JavaScript is unnecessary`);
    if (production) assert(!/<style\b/i.test(body), `${pagePath}: unexpected inline stylesheet`);
    assert.equal((body.match(/<main\b/gi) ?? []).length, 1, `${pagePath}: one main landmark is required`);
    assert.equal((body.match(/<h1\b/gi) ?? []).length, 1, `${pagePath}: one page heading is required`);
    const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]!);
    assert.equal(new Set(ids).size, ids.length, `${pagePath}: duplicate IDs`);
    for (const tag of body.matchAll(/<([a-z][a-z0-9-]*)\b[^>]*>/gi)) {
      const name = tag[1]!.toLowerCase();
      if (production && /\sstyle\s*=/i.test(tag[0])) {
        assert(['td', 'th'].includes(name) && /\sstyle="text-align: (left|right|center)"/.test(tag[0]),
          `${pagePath}: unexpected inline CSS`);
      }
      // Fenced-code language metadata is allowed; layout has no class hooks.
      if (name !== 'code') assert(!/\sclass\s*=/i.test(tag[0]), `${pagePath}: class-based layout is unsupported`);
      for (const attr of tag[0].matchAll(/\s(href|src)="([^"]*)"/g)) {
        const raw = attr[2]!.replaceAll('&amp;', '&');
        if (!raw || /^(mailto:|tel:|data:)/i.test(raw)) continue;
        const url = new URL(raw, pageURL);
        const resource = name !== 'a' && !(name === 'link' && /rel="canonical"/.test(tag[0]));
        if (resource) assert.equal(url.origin, base.origin, `${pagePath}: external runtime asset ${raw}`);
        if (url.origin !== base.origin) continue;
        assert(url.pathname.startsWith(base.pathname), `${pagePath}: link escapes project path: ${raw}`);
        let target = resolve(output, decodeURIComponent(url.pathname.slice(base.pathname.length)));
        assert(target === output || target.startsWith(`${output}${sep}`), `${pagePath}: invalid local path`);
        if ((await stat(target).catch(() => null))?.isDirectory()) target = resolve(target, 'index.html');
        assert((await stat(target).catch(() => null))?.isFile(), `${pagePath}: missing local target ${raw}`);
        if (url.hash && html.has(target)) {
          const id = decodeURIComponent(url.hash.slice(1));
          assert(html.get(target)!.includes(`id="${id}"`), `${pagePath}: missing anchor ${raw}`);
        }
        links++;
      }
    }
  }
  if (production) {
    const names = await readdir(resolve(output, 'assets'));
    assert.deepEqual(names.sort(), [...releaseContentNames].sort(), 'Unexpected production framework asset inventory');
    const files = new Map(await Promise.all(releaseContentNames.map(async name =>
      [name, await readFile(resolve(output, 'assets', name))] as const)));
    assertAssetChecksums(production.checksums, files);
    console.log(`Validated ${html.size} HTML pages and ${links} internal links/assets under ${base.pathname}; emitted assets match the release manifest.`);
    return;
  }
  const license = await readFile('LICENSE');
  for (const name of releaseContentNames) {
    const built = await readFile(`build/${name}`);
    assert.deepEqual(await readFile(resolve(output, 'assets', name)), built, `${name}: docs must use this checkout's build`);
    if (name === 'LICENSE') assert.deepEqual(built, license, 'The site must distribute the canonical LICENSE');
    else {
      assert(built.length > 0 && !/@import\b/i.test(built.toString('utf8')), `${name}: incomplete standalone CSS`);
      assertLicensedCSS(built, license.toString('utf8'));
    }
  }
  console.log(`Validated ${html.size} HTML pages and ${links} internal links/assets under ${base.pathname}; both CSS files and LICENSE match the current build.`);
}

if (basename(process.argv[1] ?? '') === 'check.mts') {
  checkDocumentation(process.argv[2] ?? 'docs/public').catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
