// Validate the generated site locally, including a GitHub Pages project prefix.
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { assertLicensedCSS } from '../tools/license-css.mts';

const output = resolve(process.argv[2] ?? 'docs/public');
async function htmlFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory()
    ? htmlFiles(resolve(directory, entry.name)) : entry.name.endsWith('.html')
      ? [resolve(directory, entry.name)] : []))).flat();
}
const pages = await htmlFiles(output);
const html = new Map(await Promise.all(pages.map(async path => [path, await readFile(path, 'utf8')] as const)));
const home = html.get(resolve(output, 'index.html'))!;
const canonical = /<link\s+rel="canonical"\s+href="([^"]+)"/.exec(home)?.[1];
assert(canonical, 'The landing page must identify its canonical base URL');
const base = new URL(canonical);
assert(base.pathname.endsWith('/'), 'The documentation base path must end in /');
let links = 0;
for (const [path, body] of html) {
  const pagePath = relative(output, path).split(sep).join('/').replace(/index\.html$/, '');
  const pageURL = new URL(pagePath, base);
  assert(!/<script\b|\son[a-z]+\s*=|javascript:/i.test(body), `${pagePath}: runtime JavaScript is unnecessary`);
  assert.equal((body.match(/<main\b/gi) ?? []).length, 1, `${pagePath}: one main landmark is required`);
  assert.equal((body.match(/<h1\b/gi) ?? []).length, 1, `${pagePath}: one page heading is required`);
  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]!);
  assert.equal(new Set(ids).size, ids.length, `${pagePath}: duplicate IDs`);
  for (const tag of body.matchAll(/<([a-z][a-z0-9-]*)\b[^>]*>/gi)) {
    const name = tag[1]!.toLowerCase();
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
const license = await readFile('LICENSE');
for (const name of ['declass.css', 'declass.min.css', 'LICENSE']) {
  const built = await readFile(`build/${name}`);
  assert.deepEqual(await readFile(resolve(output, 'assets', name)), built, `${name}: docs must use this checkout's build`);
  if (name === 'LICENSE') assert.deepEqual(built, license, 'The site must distribute the canonical LICENSE');
  else {
    assert(built.length > 0 && !/@import\b/i.test(built.toString('utf8')), `${name}: incomplete standalone CSS`);
    assertLicensedCSS(built, license.toString('utf8'));
  }
}
console.log(`Validated ${html.size} HTML pages and ${links} internal links/assets under ${base.pathname}; both CSS files and LICENSE match the current build.`);
