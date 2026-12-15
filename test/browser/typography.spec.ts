import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

test.beforeEach(async ({ page }) => { await page.goto('/examples/demo.html'); });

test('all source modules load through HTTP in layer order and all 53 public tokens inherit @platform', async ({ page }) => {
  const names = readFileSync(resolve(__dirname, '../public-tokens.tsv'), 'utf8')
    .split('\n').filter(line => line.startsWith('--declass-')).map(line => line.split('\t')[0]!);
  expect(names).toHaveLength(53);
  const sample = await page.evaluate(names => {
    const entry = document.querySelector<HTMLLinkElement>('link[href="../src/semantic.css"]')!.sheet!;
    const imports = [...entry.cssRules].filter(rule => rule instanceof CSSImportRule).map(rule => ({
      layer: rule.layerName, loadedRules: rule.styleSheet!.cssRules.length,
    }));
    const root = getComputedStyle(document.documentElement), child = getComputedStyle(document.querySelector('#scope-inherit p')!);
    return { imports, tokens: names.map(name => ({ name, root: root.getPropertyValue(name).trim(), child: child.getPropertyValue(name).trim() })) };
  }, names);
  expect(sample.imports.map(module => module.layer)).toEqual(['tokens', 'themes', 'base', 'typography', 'structure', 'content', 'forms', 'print']);
  for (const module of sample.imports) expect(module.loadedRules, module.layer ?? 'unlayered import').toBeGreaterThan(0);
  for (const token of sample.tokens) {
    expect(token.root, token.name).not.toBe('');
    expect(token.child, token.name).toBe(token.root);
  }
});

test('native content semantics and required CSS features remain available', async ({ page }) => {
  const features = await page.evaluate(() => [CSS.supports('color', 'light-dark(white, black)'),
    CSS.supports('color', 'oklch(50% .1 255)'), CSS.supports('selector(:has(*))'), CSS.supports('color-scheme', 'light dark')]);
  expect(features).toEqual([true, true, true, true]);
  await expect(page.locator('table')).toHaveCSS('display', 'table');
  await expect(page.locator('summary').first()).toHaveCSS('display', 'list-item');
  await expect(page.locator('article').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('aside:not([popover])').first()).toHaveCSS('position', 'static');
  for (const selector of ['h1', 'h6', 'nav', 'blockquote', 'figure', 'figcaption', 'fieldset', 'legend',
    'select[multiple]', 'optgroup', 'datalist', 'output', 'progress:not([value])', 'meter', 'dialog', '[popover]', 'dfn', 'q', 'var', 'bdi']) {
    await expect(page.locator(selector).first(), selector).toBeAttached();
  }
});

test('headings, links, tables and nested code keep readable typography', async ({ page }) => {
  const headings = await page.locator('h1,h2,h3,h4,h5,h6').evaluateAll(elements => {
    const samples = new Map<string, number>();
    for (const element of elements) samples.set(element.tagName, parseFloat(getComputedStyle(element).fontSize));
    return [...samples.values()];
  });
  expect(headings).toHaveLength(6);
  for (let i = 1; i < headings.length; i++) expect(headings[i - 1]!).toBeGreaterThanOrEqual(headings[i]!);
  const link = page.locator('#writing a[href]').first();
  await expect(link).toHaveCSS('text-decoration-line', 'underline');
  await expect(page.locator('th').first()).toHaveCSS('text-align', 'start');
  await expect(page.locator('table')).toHaveCSS('font-variant-numeric', 'tabular-nums');
  const code = await page.locator('pre kbd, kbd kbd').evaluateAll(elements => elements.map(element => ({
    child: getComputedStyle(element).fontSize,
    parent: getComputedStyle(element.closest('pre') ?? element.parentElement!).fontSize,
  })));
  expect(code.length).toBeGreaterThan(0);
  for (const sample of code) expect(sample.child).toBe(sample.parent);
  await expect(page.locator('pre').first()).toHaveCSS('white-space', 'pre');
  await expect(page.locator('pre').first()).toHaveCSS('overflow-x', 'auto');
});

test('native nesting and inherited consumer tokens change real child spacing without changing root defaults', async ({ page }) => {
  await page.locator('main').evaluate(main => main.insertAdjacentHTML('beforeend',
    '<section id="consumer-probe"><p id="consumer-child">Consumer CSS probe</p></section>'));
  await page.addStyleTag({ content: '#consumer-probe { --declass-space-4: 23px; --consumer-padding: 7px; color: oklch(43% 0.14 255); & > p { padding-inline-start: var(--consumer-padding); } }' });
  await expect(page.locator('#consumer-child')).toHaveCSS('padding-inline-start', '7px');
  await expect(page.locator('#consumer-child')).toHaveCSS('margin-block-end', '23px');
  await expect(page.locator('#consumer-probe')).toHaveCSS('color', /oklch\(/);
  expect(await page.locator('html').evaluate(root => getComputedStyle(root).getPropertyValue('--declass-space-4').trim())).toBe('1rem');
});
