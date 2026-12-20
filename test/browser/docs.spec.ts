import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { colors, palettes, setTheme } from '../helpers/colors';

// Inspection through Playwright remains available; the actual document context
// cannot execute page scripts, including while using links and native details.
test.use({ javaScriptEnabled: false });

const production = !!process.env.DECLASS_DOCS_OUTPUT;
const base = production ? process.env.DECLASS_DOCS_BASE_PATH! : '/declass-css/';
const cssReference = production ? process.env.DECLASS_DOCS_CSS_REFERENCE! : 'build/declass.min.css';

async function expectTokenReference(page: Page) {
  const lists = page.locator('article dl');
  await expect(lists).toHaveCount(5);
  const entries = await lists.locator(':scope > dt').evaluateAll(terms => terms.map(term => {
    const definition = term.nextElementSibling;
    const text = definition?.textContent?.trim() ?? '';
    const value = definition?.querySelector('code')?.textContent?.trim() ?? '';
    const flow = (element: Element | null) => {
      if (!element) return false;
      const style = getComputedStyle(element), rect = element.getBoundingClientRect();
      return style.display === 'block' && style.position === 'static'
        && style.visibility === 'visible' && rect.width > 0 && rect.height > 0;
    };
    return { name: term.textContent?.trim(), definition: definition?.tagName, value,
      labeled: /^Default:/.test(text), purpose: text.replace(/^Default:\s*/, '').replace(value, '').replace(/^[.\s]+/, ''),
      normalFlow: flow(term) && flow(definition) };
  }));
  const names = (await readFile('test/public-tokens.tsv', 'utf8')).trim().split('\n').slice(1).map(line => line.split('\t')[0]!).sort();
  expect(entries).toHaveLength(53);
  expect(entries.map(entry => entry.name).sort()).toEqual(names);
  for (const entry of entries) {
    expect(entry.definition, `${entry.name}: native definition`).toBe('DD');
    expect(entry.labeled, `${entry.name}: labeled default`).toBe(true);
    expect(entry.value, `${entry.name}: code-formatted default`).not.toBe('');
    expect(entry.purpose, `${entry.name}: explanation`).not.toBe('');
    expect(entry.normalFlow, `${entry.name}: visible ordinary document flow`).toBe(true);
  }
  const paletteTable = page.locator('article table');
  await expect(paletteTable).toHaveCount(1);
  await expect(paletteTable).toHaveCSS('display', 'table');
  await expect(paletteTable.locator('tbody tr')).toHaveCount(4);
}

test('documentation loads its expected standalone CSS under the configured path without JavaScript @platform', async ({ page }) => {
  const response = await page.goto(base);
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('declass-css — Style HTML. Not classes.');
  await expect(page.getByRole('main')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'violet');
  await expect(page.locator('script, style, [style]')).toHaveCount(0);
  const presentationHooks = await page.locator('*').evaluateAll(elements => elements.flatMap(element => {
    const problems = [...element.attributes].filter(attribute => attribute.name.startsWith('on') || /^\s*javascript:/i.test(attribute.value))
      .map(attribute => `${element.tagName}[${attribute.name}]`);
    if (element.hasAttribute('class') && !(element.tagName === 'CODE' && element.parentElement?.tagName === 'PRE'
      && [...element.classList].every(name => /^language-[\w+-]+$/.test(name)))) problems.push(`${element.tagName}[class]`);
    return problems;
  }));
  expect(presentationHooks).toEqual([]);

  const icon = page.locator('link[rel="icon"]');
  await expect(icon).toHaveAttribute('href', `${base}favicon.svg`);
  const homeLink = page.getByRole('banner').getByRole('link', { name: 'declass-css', exact: true });
  await expect(homeLink).toHaveCSS('text-decoration-line', 'none');
  const logo = homeLink.locator('img');
  await expect(logo).toHaveAttribute('alt', '');
  await expect(logo).toHaveAttribute('src', `${base}favicon.svg`);
  const logoAsset = await page.request.get(`${base}favicon.svg`);
  expect(logoAsset.ok()).toBe(true);
  expect(logoAsset.headers()['content-type']).toContain('image/svg+xml');

  const stylesheets = await page.locator('link[rel="stylesheet"]').evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(stylesheets).toEqual([`${base}assets/declass.min.css`, `${base}site.css`]);
  for (const stylesheet of stylesheets) {
    const asset = await page.request.get(stylesheet!);
    expect(asset.ok(), stylesheet!).toBe(true);
    expect(asset.headers()['content-type']).toContain('text/css');
    if (stylesheet === `${base}assets/declass.min.css`) expect(await asset.body()).toEqual(await readFile(cssReference));
  }
  const loading = await page.evaluate(() => ({
    imports: [...document.styleSheets].flatMap(sheet => [...sheet.cssRules]).filter(rule => rule instanceof CSSImportRule).length,
    tokenNames: [...getComputedStyle(document.documentElement)].filter(name => name.startsWith('--declass-')).sort(),
  }));
  expect(loading.imports).toBe(0);
  const names = (await readFile('test/public-tokens.tsv', 'utf8')).trim().split('\n').slice(1).map(line => line.split('\t')[0]!).sort();
  expect(names).toHaveLength(53);
  expect(loading.tokenNames).toEqual(names);
  const resources = await page.evaluate(() => performance.getEntriesByType('resource').map(resource => {
    const url = new URL(resource.name);
    return { origin: url.origin, path: url.pathname };
  }));
  expect(resources.length).toBeGreaterThanOrEqual(2);
  for (const resource of resources) {
    expect(resource.origin).toBe(new URL(page.url()).origin);
    expect(resource.path.startsWith(base)).toBe(true);
  }
});

test('published standalone examples keep the documentation utility bar separate and omit it in print @platform', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  for (const [example, title] of [
    ['article', 'Article'], ['documentation', 'Documentation'],
    ['form', 'Native form'], ['print', 'Print handout'],
  ] as const) {
    await page.emulateMedia({ media: 'screen' });
    await page.goto(`${base}examples/${example}/`);
    await expect(page).toHaveTitle(`${title} example · declass-css`);
    const bar = page.locator('body > nav#example-navigation:first-child');
    await expect(bar).toHaveAccessibleName('Documentation');
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('link')).toHaveCount(1);
    await expect(bar.getByText('declass-css demo', { exact: true })).toBeVisible();
    const back = bar.getByRole('link', { name: 'Back to examples', exact: true });
    await expect(back).toHaveAttribute('href', `${base}examples/`);
    const sheets = await page.locator('link[rel="stylesheet"]').evaluateAll(links => links.map(link => link.getAttribute('href')));
    expect(sheets).toEqual([`${base}assets/declass.min.css`, `${base}example-navigation.css`]);
    await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
    await expect(back).toBeFocused();
    await expect(back).toHaveCSS('outline-style', 'solid');
    for (const dir of ['ltr', 'rtl']) {
      await page.locator('html').evaluate((html, direction) => html.setAttribute('dir', direction), dir);
      const bounds = await bar.evaluate(element => {
        const { left, right, bottom } = element.getBoundingClientRect();
        return { left, right, bottom, viewport: document.documentElement.clientWidth, header: element.nextElementSibling!.getBoundingClientRect().top };
      });
      expect(Math.abs(bounds.left)).toBeLessThanOrEqual(1);
      expect(Math.abs(bounds.right - bounds.viewport)).toBeLessThanOrEqual(1);
      expect(bounds.bottom).toBeLessThanOrEqual(bounds.header);
      await expect(back.locator('span')).toHaveCSS('transform', dir === 'rtl' ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none');
    }
    await page.emulateMedia({ media: 'print' });
    await expect(bar).toBeHidden();
    await expect(page.getByRole('main')).toBeVisible();
  }
});

for (const width of [320, 768]) {
  test(`documentation skip link, native navigation and code remain usable at ${width}px @platform`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base);
    const skip = page.getByRole('link', { name: 'Skip to main content', exact: true });
    const linkKey = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
    await page.keyboard.press(linkKey);
    await expect(skip).toBeFocused();
    await expect(skip).toHaveCSS('outline-style', 'solid');
    await expect(skip).toHaveCSS('outline-width', '3px');
    expect(await skip.evaluate(element => element.matches(':focus-visible'))).toBe(true);
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main-content')).toBeFocused();

    const example = page.getByRole('region', { name: 'Rendered result', exact: true });
    const details = example.locator(':scope > details');
    const conditions = details.getByText('The upper gravel path is dry.', { exact: true });
    await expect(conditions).toBeHidden();
    const disclosure = details.locator(':scope > summary').filter({ hasText: /^Conditions at the footbridge$/ });
    await disclosure.focus();
    await page.keyboard.press('Enter');
    await expect(conditions).toBeVisible();

    const primary = page.getByRole('navigation', { name: 'Primary', exact: true });
    const links = primary.getByRole('link');
    await expect(links).toHaveText(['Get started', 'Guides', 'Reference', 'Examples', 'GitHub']);
    const destinations = ['getting-started/', 'guides/', 'reference/', 'examples/'];
    for (const [index, destination] of destinations.entries()) {
      await expect(links.nth(index)).toHaveAttribute('href', `${base}${destination}`);
    }
    await expect(links.last()).toHaveAttribute('href', 'https://github.com/KaiKorla/declass-css');
    const gettingStarted = primary.getByRole('link', { name: 'Get started', exact: true });
    await gettingStarted.click();
    await expect(gettingStarted).toHaveAttribute('aria-current', 'page');
    await expect(page).toHaveURL(url => url.pathname === `${base}getting-started/`);
    await expect(page).toHaveTitle('Get started · declass-css');
    await expect(page.locator('h1')).toHaveText(/getting started/i);
    const jump = page.getByRole('link', { name: 'On this page', exact: true });
    await expect(jump).toBeVisible();
    await expect(jump).toHaveAttribute('href', '#page-contents');
    await jump.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#page-contents$/);
    const contents = page.locator('body > aside').getByRole('navigation', { name: 'On this page', exact: true });
    const sectionLink = contents.getByRole('link').first();
    await expect(sectionLink).toBeVisible();
    await expect(contents.locator('details')).toHaveCount(0);
    await sectionLink.focus();
    await expect(sectionLink).toBeFocused();
    const fragment = await sectionLink.getAttribute('href');
    expect(fragment).toMatch(/^#.+/);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${fragment}$`));
    await expect(page.locator(fragment!)).toBeVisible();
    await expect(page.locator('pre').first()).toHaveCSS('white-space', 'pre-wrap');
    const viewport = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.width);
    await expect(page.getByRole('navigation', { name: 'Primary', exact: true })).toBeVisible();

    await page.goto(`${base}tokens/`);
    await expectTokenReference(page);
    const tokensViewport = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    expect(tokensViewport.scrollWidth).toBeLessThanOrEqual(tokensViewport.width);
  });
}

test('documentation supports light and dark roots with independently nested scoped themes @platform', async ({ page }) => {
  await page.goto(`${base}themes/`);
  for (const mode of ['light', 'dark'] as const) {
    await setTheme(page, mode, 'blue');
    const root = await colors(page.locator('html'));
    const forced = await colors(page.locator('#theme-example'));
    const nested = await colors(page.locator('#theme-palette-example'));
    expect(root.dark).toBe(mode === 'dark');
    expect(root.hue).toBe('255');
    expect(forced.dark).toBe(true);
    expect(forced.hue).toBe('300');
    expect(nested.dark).toBe(true);
    expect(nested.hue).toBe('155');
    expect(nested.foreground).toEqual(forced.foreground);
    expect(nested.background).toEqual(forced.background);
    expect((await colors(page.locator('#theme-example-input'))).contrast).toBeGreaterThanOrEqual(4.5);
    await expect(page.locator('#theme-example-input')).toHaveCSS('color-scheme', /dark/);
  }
});

test('Theme Explorer changes only the preview with native radio keyboard input @platform', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(`${base}examples/theme-explorer/`);
  const root = page.locator('html');
  const preview = page.locator('#theme-preview');
  const light = page.getByRole('radio', { name: 'Light' });
  const dark = page.getByRole('radio', { name: 'Dark' });
  const violet = page.getByRole('radio', { name: 'Violet' });
  await expect(light).toBeChecked();
  await expect(violet).toBeChecked();
  const defaults = await colors(root);
  expect(defaults.dark).toBe(false);
  expect(defaults.hue).toBe(palettes.violet);
  const initialPreview = await colors(preview);

  await light.focus();
  await page.keyboard.press('ArrowDown');
  await expect(dark).toBeChecked();
  await expect(dark).toBeFocused();
  await expect(dark).toHaveCSS('outline-style', 'solid');
  expect((await colors(preview)).dark).toBe(true);

  await violet.focus();
  // Native WebKit stops at the end of the group. Reverse direction at Orange.
  for (const [key, label, palette] of [
    ['ArrowDown', 'Orange', 'orange'],
    ['ArrowUp', 'Violet', 'violet'],
    ['ArrowUp', 'Green', 'green'],
    ['ArrowUp', 'Blue', 'blue'],
  ] as const) {
    await page.keyboard.press(key);
    const radio = page.getByRole('radio', { name: label });
    await expect(radio).toBeChecked();
    await expect(radio).toBeFocused();
    const themed = await colors(preview);
    expect(themed.hue).toBe(palettes[palette]);
    expect(themed.dark).toBe(true);
    expect(themed.tokens.accent).not.toEqual(initialPreview.tokens.accent);
  }

  expect(await colors(root)).toEqual(defaults);
  await expect(preview.getByRole('link')).toBeVisible();
  await expect(preview.getByRole('button', { name: 'Reset practice fields' })).toBeVisible();
  await expect(preview.getByRole('textbox', { name: 'Survey note' })).toHaveCSS('color-scheme', /dark/);
  await expect(preview.getByRole('progressbar', { name: 'Survey progress' })).toBeVisible();
  const viewport = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
  expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.width);
});

test('documentation print media preserves readable content and light native controls @platform', async ({ page }) => {
  await page.goto(`${base}themes/`);
  await setTheme(page, 'dark', 'violet');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('color', 'rgb(0, 0, 0)');
  await expect(page.locator('html')).toHaveCSS('color-scheme', /light/);
  await expect(page.locator('#theme-example-input')).toHaveCSS('color-scheme', /light/);
  await expect(page.locator('#theme-example-input')).toHaveValue('Scoped Green Dark');
  await expect(page.locator('body > header')).toBeHidden();
  await expect(page.locator('body > footer')).toBeHidden();
  await expect(page.locator('body > header > a[href="#main-content"]')).toBeHidden();
  await expect(page.locator('main a[href="#page-contents"]')).toBeHidden();
  await expect(page.locator('body > aside')).toBeHidden();
  const navigation = page.locator('body > aside nav');
  await expect(navigation).toHaveCount(1);
  for (const landmark of await navigation.all()) await expect(landmark).toBeHidden();
  await expect(page.locator('pre').first()).toHaveCSS('white-space', 'pre-wrap');
  await expect(page.locator('script')).toHaveCount(0);

  await page.goto(`${base}tokens/`);
  await expectTokenReference(page);
});
