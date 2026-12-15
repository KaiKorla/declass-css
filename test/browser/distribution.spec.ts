import { expect, test, type Page } from '@playwright/test';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const layers = ['tokens', 'themes', 'base', 'typography', 'structure', 'content', 'forms', 'print'];
const selectors = [':root', 'body', 'main', 'body>header', 'body>header>nav>ul', 'body>header>nav a',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'a', 'blockquote', 'pre', 'code', 'table', 'th', 'td',
  'details', 'summary', '#full-name', '#topic', '#message', '#updates', '#range', '#disabled', '#invalid',
  'button', '#progress', '#meter', '#scope-inherit', '#scope-palette', '#scope-both', '#scope-mode',
  '#scope-nested-input', '#scope-nested-link', '#intl-rtl', '#intl-code', '#intl-bdi', '#intl-nav-list',
  '#intl-name', '#intl-message', '#intl-ruby rt', '#media-image', '#media-picture-image', '#media-audio',
  'iframe', 'dialog', '[popover]'];
const properties = ['color', 'background-color', 'color-scheme', 'accent-color', 'display', 'direction',
  'unicode-bidi', 'font-family', 'font-size', 'font-weight', 'line-height', 'text-align', 'text-decoration-line',
  'white-space', 'overflow-wrap', 'hyphens', 'box-sizing', 'width', 'height', 'min-height', 'max-width', 'max-height',
  'padding-block-start', 'padding-inline-start', 'margin-block-start', 'margin-block-end', 'border-top-width',
  'border-top-style', 'border-top-color', 'border-radius', 'outline-width', 'outline-offset', 'outline-style',
  'box-shadow', 'overflow-x', 'overflow-y', 'flex-wrap', 'column-gap', 'row-gap', 'break-inside', 'break-after',
  'orphans', 'widows', 'object-fit', 'opacity', 'position', 'grid-template-columns', 'grid-column-start',
  'grid-column-end', 'justify-self', 'min-inline-size'];

async function computed(page: Page, tokens: string[]) {
  return page.evaluate(({ selectors, properties, tokens }) => {
    // Minification can change custom-property serialization. Resolve every public
    // token as its CSS value type, including tokens without framework consumers.
    const container = document.createElement('div');
    container.style.cssText = 'all: initial; position: fixed; visibility: hidden; pointer-events: none; contain: strict; width: 0; height: 0; overflow: hidden;';
    const probe = document.createElement('span');
    probe.style.cssText = 'all: initial; display: block; font-family: inherit; font-size: inherit; color-scheme: inherit; transition: none;';
    container.append(probe);
    document.body.append(container);
    try {
      return Object.fromEntries(selectors.map(selector => {
        const element = document.querySelector(selector);
        if (!element) throw new Error(`Missing parity fixture: ${selector}`);
        const style = getComputedStyle(element), rect = element.getBoundingClientRect();
        container.style.fontFamily = style.fontFamily;
        container.style.fontSize = style.fontSize;
        container.style.colorScheme = style.colorScheme;
        const resolvedTokens = selector === ':root' || selector.startsWith('#scope-')
          ? Object.fromEntries(tokens.map(name => {
            const value = style.getPropertyValue(name).trim();
            if (!value) throw new Error(`Missing public token ${name} at ${selector}`);
            if (name === '--declass-accent-hue' || name === '--declass-accent-chroma') {
              const number = Number(value);
              if (!Number.isFinite(number)) throw new Error(`Invalid numeric token ${name}: ${value}`);
              return [name, number];
            }
            const property = name.startsWith('--declass-color-') || name === '--declass-focus-color' ? 'color'
              : ['--declass-font-sans', '--declass-font-mono', '--declass-font-body'].includes(name) ? 'font-family'
                : name.startsWith('--declass-font-size-') ? 'font-size'
                  : name.startsWith('--declass-line-height-') ? 'line-height' : 'width';
            if (!CSS.supports(property, value)) throw new Error(`Invalid ${property} token ${name}: ${value}`);
            probe.style.setProperty(property, value);
            const resolved = getComputedStyle(probe).getPropertyValue(property);
            probe.style.removeProperty(property);
            // Restore inherited font context after probing a font-size/family token.
            if (property === 'font-size' || property === 'font-family') probe.style.setProperty(property, 'inherit');
            return [name, resolved];
          })) : {};
        return [selector, {
          style: Object.fromEntries(properties.map(name => [name, style.getPropertyValue(name)])),
          rect: { width: rect.width, height: rect.height, left: rect.left, top: rect.top },
          tokens: resolvedTokens,
        }];
      }));
    } finally {
      container.remove();
    }
  }, { selectors, properties, tokens });
}

for (const [width, scheme] of [[320, 'light'], [768, 'dark']] as const) {
  test(`modular source and distributions have identical styles and pixels at ${width}px ${scheme} @platform`, async ({ page, context }, testInfo) => {
    test.setTimeout(60_000);
    const tokens = (await readFile('test/public-tokens.tsv', 'utf8')).trim().split('\n').slice(1).map(line => line.split('\t')[0]!);
    expect(tokens).toHaveLength(53);
    const variants = [
      { name: 'modular source', stylesheet: '/src/semantic.css', page },
      { name: 'readable bundle', stylesheet: '/build/declass.css', page: await context.newPage() },
      { name: 'minified bundle', stylesheet: '/build/declass.min.css', page: await context.newPage() },
    ];
    // During migration, compare the immutable historical artifact too. It remains
    // outside the repository and is served by this test-only route over HTTP.
    if (process.env.DECLASS_LEGACY_CSS) {
      const legacy = await readFile(process.env.DECLASS_LEGACY_CSS);
      const historical = await context.newPage();
      await historical.route('**/build/declass.legacy.css', route => route.fulfill({ body: legacy, contentType: 'text/css; charset=utf-8' }));
      variants.push({ name: 'historical bundle', stylesheet: '/build/declass.legacy.css', page: historical });
    }
    const generatedReferences: string[] = [];
    try {
      for (const variant of variants.slice(1)) {
        // Replace only the main stylesheet. Examples and all CSS still use HTTP.
        await variant.page.route('**/examples/demo.html', async route => {
          const response = await route.fetch();
          const original = await response.text();
          expect(original).toContain('href="../src/semantic.css"');
          await route.fulfill({ response, body: original.replace('href="../src/semantic.css"', `href="${variant.stylesheet}"`) });
        });
      }
      for (const { name, page: target, stylesheet } of variants) {
        await target.setViewportSize({ width, height: 900 });
        await target.emulateMedia({ colorScheme: scheme });
        await target.goto('/examples/demo.html');
        await target.locator('link[href="demo.css"]').evaluate((e: HTMLLinkElement) => { e.disabled = true; });
        // Compare laid-out native controls, including the optional inputs inside disclosures.
        await target.locator('details').evaluateAll(elements => elements.forEach(e => { (e as HTMLDetailsElement).open = true; }));
        await expect(target.locator('#invalid')).toHaveCSS('border-radius', '4px');
        await target.waitForFunction(() => Array.from(document.images).every(e => e.complete && e.naturalWidth > 0));
        await target.addStyleTag({ content: layers.map(name => `@layer ${name} { #distribution-probe { --distribution-normal: ${name}; --distribution-important: ${name} !important; } }`).join('\n') });
        await target.evaluate(() => { const probe = document.createElement('p'); probe.id = 'distribution-probe'; probe.hidden = true; document.body.append(probe); });
        const architecture = await target.evaluate(() => {
          const link = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]')!;
          const rules = Array.from(link.sheet!.cssRules);
          const imports = rules.filter((r): r is CSSImportRule => r instanceof CSSImportRule);
          const blocks = rules.filter((r): r is CSSRule & { name: string; cssRules: CSSRuleList } => 'name' in r && 'cssRules' in r);
          const moduleRules = imports.length
            ? imports.map(r => ({ name: (r as CSSImportRule & { layerName: string }).layerName, rules: r.styleSheet!.cssRules.length }))
            : blocks.map(r => ({ name: r.name, rules: r.cssRules.length }));
          const moduleNames = [...new Set(moduleRules.map(module => module.name))];
          // A compiler can remove a redundant layer-order statement. First
          // declarations/imports/blocks still establish the same native order.
          const order = [...new Set(rules.flatMap(rule => {
            if (rule instanceof CSSImportRule) return [(rule as CSSImportRule & { layerName: string }).layerName];
            if ('name' in rule && 'cssRules' in rule) return [String(rule.name)];
            const statement = /^@layer\s+([^;{]+);$/.exec(rule.cssText);
            return statement ? statement[1]!.split(',').map(name => name.trim()) : [];
          }))];
          const style = getComputedStyle(document.documentElement), probe = getComputedStyle(document.querySelector('#distribution-probe')!);
          return { moduleNames, populated: moduleNames.map(name => moduleRules.filter(module => module.name === name).some(module => module.rules > 0)),
            order,
            tokenNames: Array.from(style).filter(name => name.startsWith('--declass-')).sort(),
            normal: probe.getPropertyValue('--distribution-normal').trim(), important: probe.getPropertyValue('--distribution-important').trim(),
            width: innerWidth, dark: matchMedia('(prefers-color-scheme: dark)').matches };
        });
        expect(architecture.moduleNames, `${name}: all eight layers retain their order`).toEqual(layers);
        expect(architecture.populated, `${name}: every layer remains populated`).toEqual(layers.map(() => true));
        expect(architecture.order, `${name}: native established layer order`).toEqual(layers);
        expect(architecture.tokenNames, name).toEqual([...tokens].sort());
        expect(architecture, name).toMatchObject({ normal: 'print', important: 'tokens', width, dark: scheme === 'dark' });
        const resources = await target.evaluate(() => performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname)
          .filter(path => /^\/(src|build)\/.*\.css$/.test(path)).sort());
        expect(resources, `${name}: complete stylesheet resource graph`).toEqual(stylesheet === '/src/semantic.css'
          ? [...layers, 'semantic'].map(layer => `/src/${layer}.css`).sort() : [stylesheet]);
      }
      const compare = async (state: string) => {
        const source = await computed(page, tokens);
        for (const variant of variants.slice(1)) expect(await computed(variant.page, tokens), `${variant.name}: ${state}`).toEqual(source);
      };
      await compare('default public token values, geometry and representative computed properties');
      for (const palette of ['blue', 'green', 'violet', 'orange']) for (const mode of ['light', 'dark', 'auto']) {
        for (const { page: target } of variants) await target.locator('html').evaluate((e, state) => {
          e.dataset.mode = state.mode; e.dataset.palette = state.palette;
        }, { mode, palette });
        await compare(`${palette}/${mode}`);
      }
      for (const { page: target } of variants) {
        await target.locator('html').evaluate(e => { e.dataset.mode = 'auto'; e.dataset.palette = 'blue'; });
        await target.addStyleTag({ content: ':root { --declass-space-4: 23px; --declass-content-width: 61ch; --declass-accent-hue: 170; } #scope-palette { --declass-accent-chroma: .08; }' });
      }
      await compare('consumer token overrides');
      for (const { page: target } of variants) await target.locator('#scope-nested-input').evaluate((e: HTMLInputElement) => e.focus({ preventScroll: true }));
      await compare('focused native control');
      for (const { name, page: target } of variants.slice(1)) {
        const beforeMutation = await computed(target, tokens);
        const mutation = await target.addStyleTag({ content: ':root { --declass-space-4: 31px; } body { font-size: 31px; }' });
        expect(await computed(target, tokens), `${name}: positive control detects a real consumer style change`).not.toEqual(beforeMutation);
        await mutation.evaluate(e => e.parentNode!.removeChild(e));
      }

      for (const { page: target } of variants) {
        await target.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
      }
      // Bundle-only mutations can change scroll anchoring. Independent
      // scrollIntoView calls can round fractional anchors differently, so use
      // one source-derived integer coordinate for every delivery path.
      const origin = await page.locator('#scope-palette').evaluate(e => ({
        x: 0, y: Math.floor(e.getBoundingClientRect().top + scrollY),
      }));
      for (const { page: target } of variants) await target.evaluate(({ x, y }) =>
        scrollTo({ left: x, top: y, behavior: 'instant' }), origin);
      for (const { name, page: target } of variants.slice(1)) expect(await target.evaluate(() => ({ x: scrollX, y: scrollY })), `${name}: matching screenshot scroll origins`)
        .toEqual(await page.evaluate(() => ({ x: scrollX, y: scrollY })));
      await compare('restored styles and geometry after the positive control');
      // This generated source reference checks same-run parity, never historical baseline approval.
      const comparePixels = async (media: string) => {
        const name = `parity-generated-${width}-${scheme}-${media}.png`;
        const reference = testInfo.snapshotPath(name);
        generatedReferences.push(reference);
        await mkdir(dirname(reference), { recursive: true });
        await writeFile(reference, await page.screenshot({ animations: 'disabled', caret: 'hide', scale: 'css' }));
        for (const variant of variants.slice(1)) await test.step(`${variant.name}: exact ${media} pixels`, async () => {
          await expect(variant.page).toHaveScreenshot(name, { animations: 'disabled', caret: 'hide', scale: 'css', threshold: 0, maxDiffPixels: 0 });
        });
      };
      await comparePixels('screen');
      for (const { page: target } of variants) {
        await target.emulateMedia({ media: 'print' });
        await target.evaluate(() => scrollTo(0, 0));
      }
      await compare('actual emulated print media');
      for (const { page: target } of variants) {
        await expect(target.locator('body>header>nav>ul')).toHaveCSS('display', 'block');
        await expect(target.locator('html')).toHaveCSS('color-scheme', /light/);
      }
      await comparePixels('print');
    } finally {
      await Promise.all(variants.slice(1).map(variant => variant.page.close()));
      await Promise.all(generatedReferences.map(reference => rm(reference, { force: true })));
    }
  });
}
