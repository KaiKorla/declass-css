import { expect, test } from '@playwright/test';

test('print module is media-scoped and leaves screen styles unchanged', async ({ page }) => {
  await page.goto('/examples/demo.html');
  const observations = await page.evaluate(() => {
    const link = document.querySelector<HTMLLinkElement>('link[href="../src/semantic.css"]');
    const imported = Array.from(link!.sheet!.cssRules).find((rule): rule is CSSImportRule => rule instanceof CSSImportRule && (rule as CSSImportRule & { layerName?: string }).layerName === 'print');
    if (!imported?.styleSheet) throw new Error('Missing loaded print module');
    const sheet = imported.styleSheet;
    const scoped = Array.from(sheet.cssRules).every(rule => rule instanceof CSSMediaRule && rule.conditionText === 'print');
    const sample = () => Array.from(document.querySelectorAll('*')).map(e => {
      const style = getComputedStyle(e);
      return Array.from(style).map(name => style.getPropertyValue(name));
    });
    const before = sample();
    sheet.disabled = true;
    const disabled = sample();
    sheet.disabled = false;
    return { scoped, before, disabled, restored: sample() };
  });
  expect(observations.scoped).toBe(true);
  expect(observations.disabled).toEqual(observations.before);
  expect(observations.restored).toEqual(observations.before);
});

for (const fixture of ['/examples/print.html', '/examples/demo.html', '/test/layout.html']) {
  test(`print media keeps ${fixture} readable across root and scoped themes`, async ({ page }) => {
    await page.goto(fixture);
    await page.emulateMedia({ media: 'print' });
    for (const mode of ['auto', 'light', 'dark']) {
      for (const palette of ['blue', 'green', 'violet', 'orange']) {
        await page.locator('html').evaluate((e, state) => {
          e.dataset.mode = state.mode;
          e.dataset.palette = state.palette;
        }, { mode, palette });
        await expect(page.locator('html')).toHaveCSS('color-scheme', /^(?:light only|only light)$/);
        const colored = await page.locator('html,body,h1,h2,p,a[href],blockquote,code,kbd,samp,th,td,figcaption,input,select,textarea,button,summary,dt,dd,mark')
          .evaluateAll(elements => {
            const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
            const context = canvas.getContext('2d', { willReadFrequently: true })!;
            const rgba = (color: string) => { context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1); return Array.from(context.getImageData(0, 0, 1, 1).data); };
            const luminance = (color: number[]) => color.slice(0, 3).map(value => { const x = value / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index]!, 0);
            return elements.filter(e => e.getClientRects().length).map(e => {
            const s = getComputedStyle(e);
            const foreground = rgba(s.color), background = rgba(s.backgroundColor);
            return { selector: e.id || e.tagName, contrastOnPaper: 1.05 / (luminance(foreground) + 0.05), paleBackground: background[3] === 0 || luminance(background) >= 0.8,
              shadow: s.boxShadow, textShadow: s.textShadow, outline: s.outlineStyle };
          }); });
        expect(colored.length).toBeGreaterThan(10);
        for (const sample of colored) {
          expect(sample.contrastOnPaper, `${fixture} ${sample.selector} ${mode}/${palette} text on paper`).toBeGreaterThanOrEqual(7);
          expect(sample, `${fixture} ${sample.selector} ${mode}/${palette}`).toMatchObject({ paleBackground: true, shadow: 'none', textShadow: 'none', outline: 'none' });
        }
        await expect(page.locator('body > header:visible, body > footer:visible, nav:visible')).toHaveCount(0);
        if (fixture !== '/test/layout.html') {
          await expect(page.locator('pre').first()).toHaveCSS('white-space', 'pre-wrap');
          await expect(page.locator('pre').first()).toHaveCSS('overflow-x', 'visible');
          expect(await page.locator('pre').first().evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
        }
      }
    }
  });
}

test('print code, table fragmentation hints, current values and native visibility remain intact', async ({ page, browserName }, testInfo) => {
  await page.goto('/examples/print.html');
  await page.locator('#print-code').evaluate(pre => {
    pre.style.backgroundColor = '#192232';
    pre.querySelector('code')!.style.color = '#e6d5f7';
  });
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#print-code')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('#print-code code')).toHaveCSS('color', 'rgb(0, 0, 0)');
  await expect(page.locator('#print-table')).toHaveCSS('display', 'table');
  await expect(page.locator('#print-table')).toHaveCSS('break-inside', 'auto');
  await expect(page.locator('thead')).toHaveCSS('display', 'table-header-group');
  await expect(page.locator('tbody tr')).toHaveCount(40);
  await expect(page.locator('tbody tr').last()).toContainText('PRINT-TABLE-END-040');
  await expect(page.locator('h2').first()).toHaveCSS('break-after', 'avoid');
  const paragraph = page.locator('main p').first();
  const lineKeeps = await paragraph.evaluate(e => ['orphans', 'widows'].map(property => ({
    property, supported: CSS.supports(property, '3'), computed: getComputedStyle(e).getPropertyValue(property),
  })));
  await testInfo.attach('print-fragmentation-capabilities', {
    body: JSON.stringify(lineKeeps, null, 2), contentType: 'application/json',
  });
  for (const capability of lineKeeps) {
    // Firefox does not implement these native properties (Mozilla bug 137367).
    // Keep the remaining print checks running and expose each unsupported hint.
    if (browserName === 'firefox' && !capability.supported) {
      testInfo.annotations.push({ type: 'unsupported-native-capability', description: `${capability.property}: Firefox lacks native support; https://bugzilla.mozilla.org/show_bug.cgi?id=137367` });
      continue;
    }
    expect(capability.supported, `${browserName} support for ${capability.property}`).toBe(true);
    await expect(paragraph).toHaveCSS(capability.property, '3');
  }
  if (lineKeeps.some(capability => !capability.supported)) {
    testInfo.annotations.push({ type: 'manual-release-gate', description: 'Native Firefox print pagination and paragraph fragmentation remain unverified; unsupported orphans/widows hints are not a framework pass.' });
  }
  expect(await page.locator('#print-code').evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(10);
  await expect(page.locator('#print-code')).toContainText('PRINT-CODE-END');
  expect(await page.locator('#print-image').evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0 && e.getBoundingClientRect().right <= innerWidth + 1)).toBe(true);
  await expect(page.locator('#print-name')).toHaveValue('Quarterly observations');
  await expect(page.locator('#print-notes')).toHaveValue(/PRINT-FORM-VALUE/);
  await expect(page.locator('#print-choice')).toHaveValue('Reviewed');
  await expect(page.locator('#print-disabled')).toHaveValue('Retained disabled value');
  await expect(page.locator('#print-disabled')).toHaveCSS('opacity', '1');
  await expect(page.locator('#print-open-details p')).toBeVisible();
  await expect(page.locator('#print-closed-details p')).not.toBeVisible();
  await expect(page.locator('#print-end')).toBeVisible();
});

test('print neutralizes nested dark controls and keeps media while omitting navigation', async ({ page }) => {
  await page.goto('/examples/demo.html');
  await page.locator('#mode-dark').check();
  await page.locator('#palette-violet').check();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#scope-nested-input')).toHaveCSS('color-scheme', /^(?:light only|only light)$/);
  await expect(page.locator('#scope-nested-input')).toHaveValue('A violet-dark control');
  for (const selector of ['#media-audio', '#media-iframe', '#media-caption', '#media-picture-caption', '#media-dark-caption']) {
    await expect(page.locator(selector)).toBeVisible();
  }
  await page.goto('/test/layout.html');
  for (const selector of ['#layout-header-unordered', '#layout-header-ordered']) {
    await expect(page.locator(selector)).toBeHidden();
  }
});

test('print preserves article metadata and the non-navigation part of an outer aside', async ({ page }) => {
  await page.goto('/examples/print.html');
  const aside = page.locator('body > aside');
  const main = page.locator('body > main');
  await expect(aside.locator('nav')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(main.getByRole('heading', { name: 'A document for paper' })).toBeVisible();
  await expect(main.locator('article header time')).toBeVisible();
  await expect(main.locator('article footer')).toBeVisible();
  await expect(main.getByRole('link', { name: 'reference to the table' })).toHaveCSS('text-decoration-line', 'underline');
  await expect(main.locator('nav')).toBeHidden();
  await expect(aside.locator('nav')).toBeHidden();
  await expect(aside.getByRole('link', { name: 'code sample' })).toBeVisible();
  const [mainBox, asideBox] = await Promise.all([main.boundingBox(), aside.boundingBox()]);
  expect(asideBox!.y).toBeGreaterThanOrEqual(mainBox!.y + mainBox!.height);

  await aside.evaluate(element => { element.replaceChildren(element.querySelector('nav')!); });
  await expect(aside).toHaveCSS('display', 'none');
});

for (const format of ['A4', 'Letter'] as const) {
  test(`Chromium emits a ${format} paginated PDF for manual content review`, async ({ page, browserName }, testInfo) => {
    test.skip(browserName !== 'chromium', 'Playwright PDF output is Chromium-only; native pagination remains a manual gate in other engines.');
    await page.goto('/examples/print.html');
    const path = testInfo.outputPath(`print-${format}.pdf`);
    const pdf = await page.pdf({ path, format, printBackground: false, margin: { top: '15mm', right: '15mm', bottom: '15mm', left: '15mm' } });
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(1000);
    await testInfo.attach(`print-${format}`, { path, contentType: 'application/pdf' });
    testInfo.annotations.push({ type: 'manual-release-gate', description: 'Review all 40 rows, current form values, markers, repeated headers and heading keeps. PDF creation alone does not prove content completeness.' });
  });
}
