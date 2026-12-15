import { expect, test } from '@playwright/test';

test('live demo language metadata and international content reflow remain intact', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/examples/demo.html');
  for (const language of ['de', 'en', 'ja', 'zh']) {
    await expect(page.locator(`#intl-${language}`)).toHaveAttribute('lang', new RegExp(`^${language}(?:-|$)`));
    expect(await page.locator(`#intl-${language}`).evaluate((element, language) => element.matches(`:lang(${language})`), language)).toBe(true);
  }
  await expect(page.locator('#intl-rtl')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('#intl-rtl')).toHaveCSS('direction', 'rtl');
  await expect(page.locator('#intl-code')).toHaveCSS('direction', 'ltr');
  const content = await page.locator('#intl-de,#intl-en,#intl-mixed,#intl-ja,#intl-zh,#intl-ar,#intl-form input,#intl-form textarea,#intl-form button,#intl-nav a')
    .evaluateAll(elements => elements.map(element => {
      const box = element.getBoundingClientRect();
      return { id: element.id, fits: box.left >= -1 && box.right <= innerWidth + 1 && element.scrollWidth <= element.clientWidth + 1 };
    }));
  expect(content.length).toBeGreaterThan(6);
  for (const element of content) expect(element.fits, element.id).toBe(true);
});

test('native Arabic direction, dir=auto and bidi isolation survive CSS @platform', async ({ page }) => {
  await page.goto('/test/international.html');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  for (const selector of ['html', 'body', '#intl-ar', '#intl-name', '#intl-topic', '#intl-table', '#intl-summary']) {
    await expect(page.locator(selector)).toHaveCSS('direction', 'rtl');
  }
  for (const selector of ['#intl-en', '#intl-de', '#intl-fr', '#intl-ja', '#intl-zh', '#intl-email', '#intl-pre', '#intl-lang-only', '#intl-ltr-code']) {
    await expect(page.locator(selector)).toHaveCSS('direction', 'ltr');
  }
  await page.locator('#intl-auto-input').fill('مرحبا بالعالم');
  await expect(page.locator('#intl-auto-input')).toHaveCSS('direction', 'rtl');
  await page.locator('#intl-auto-input').fill('Hello, world!');
  await expect(page.locator('#intl-auto-input')).toHaveCSS('direction', 'ltr');
  await expect(page.locator('#intl-message')).toHaveCSS('direction', 'rtl');
  await expect(page.locator('#intl-bdi')).toHaveCSS('unicode-bidi', /isolate/);
  await expect(page.locator('#intl-bdi-auto')).toHaveCSS('direction', 'rtl');
  await expect(page.locator('#intl-bdo')).toHaveCSS('unicode-bidi', /override/);
  expect(await page.locator('#intl-bdo').evaluate(e => {
    const node = e.firstChild!;
    const range = document.createRange();
    range.setStart(node, 0); range.setEnd(node, 1); const a = range.getBoundingClientRect().left;
    range.setStart(node, 2); range.setEnd(node, 3);
    return a > range.getBoundingClientRect().left;
  })).toBe(true);
});

test('logical indentation, table order, quotes and navigation follow RTL', async ({ page }) => {
  await page.goto('/test/international.html');
  await expect(page.locator('#intl-list')).toHaveCSS('padding-left', '0px');
  expect(await page.locator('#intl-list').evaluate(e => parseFloat(getComputedStyle(e).paddingRight))).toBeGreaterThan(0);
  await expect(page.locator('#intl-definition')).toHaveCSS('margin-left', '0px');
  expect(await page.locator('#intl-definition').evaluate(e => parseFloat(getComputedStyle(e).marginRight))).toBeGreaterThan(0);
  await expect(page.locator('#intl-check')).toHaveCSS('margin-right', '0px');
  expect(await page.locator('#intl-check').evaluate(e => parseFloat(getComputedStyle(e).marginLeft))).toBeGreaterThan(0);
  const first = await page.locator('#intl-first-cell').boundingBox();
  const second = await page.locator('#intl-second-cell').boundingBox();
  expect(first!.x).toBeGreaterThan(second!.x);
  await expect(page.locator('#intl-first-cell')).toHaveCSS('text-align', 'start');
  await expect(page.locator('#intl-table-caption')).toHaveCSS('text-align', 'start');
  expect(await page.locator('#intl-quote').evaluate(e => parseFloat(getComputedStyle(e).borderRightWidth))).toBeGreaterThan(0);
  await expect(page.locator('#intl-quote')).toHaveCSS('border-left-width', '0px');
  await expect(page.locator('#intl-header-nav')).toHaveCSS('display', 'flex');
  await expect(page.locator('#intl-header-nav')).toHaveCSS('flex-wrap', 'wrap');
  await expect(page.locator('#intl-scoped-nav')).toHaveCSS('display', 'block');
  const links = page.locator('#intl-header-nav a');
  await links.first().focus();
  await page.keyboard.press('Tab');
  await expect(links.nth(1)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(links.first()).toBeFocused();
});

for (const width of [320, 768, 1280]) {
  test(`six languages, ruby and native controls reflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/test/international.html');
    for (const lang of ['ar', 'de', 'en', 'fr', 'ja', 'zh']) {
      const prose = page.locator(`#intl-${lang}`);
      await expect(prose).toHaveCSS('word-break', 'normal');
      await expect(prose).toHaveCSS('line-break', 'auto');
      await expect(prose).not.toHaveCSS('hyphens', 'auto');
      expect(await prose.evaluate(e => {
        const range = document.createRange(); range.selectNodeContents(e);
        const lines = new Set(Array.from(range.getClientRects()).filter(r => r.width && r.height).map(r => Math.round(r.top)));
        return e.scrollWidth <= e.clientWidth + 1 && lines.size > 1;
      }), lang).toBe(true);
    }
    await expect(page.locator('#intl-ruby')).toHaveCSS('writing-mode', 'horizontal-tb');
    const ruby = await page.locator('#intl-rt').boundingBox();
    expect(ruby!.width).toBeGreaterThan(0);
    expect(ruby!.height).toBeGreaterThan(0);
    expect(await page.locator('#intl-rt').evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(8);
    expect(await page.locator('#intl-ruby').evaluate(e => {
      const range = document.createRange(); range.selectNode(e.firstChild!);
      const base = range.getBoundingClientRect(), annotation = e.querySelector('rt')!.getBoundingClientRect();
      return annotation.top < base.top && annotation.bottom <= base.top + base.height * 0.6;
    })).toBe(true);
    for (const rp of await page.locator('#intl-ruby rp').all()) await expect(rp).toHaveCSS('display', 'none');
    expect(await page.locator('#intl-image').evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
    await expect(page.locator('#intl-summary')).toHaveCSS('display', 'list-item');
    await expect(page.locator('#intl-pre')).toHaveCSS('white-space', 'pre');
    await expect(page.locator('#intl-topic')).not.toHaveCSS('appearance', 'none');
    await expect(page.locator('#intl-check')).toBeChecked();
    const overflow = await page.locator('h1,h2,h3,p,label,legend,summary,figcaption,table,input,select,textarea,button,pre,nav a').evaluateAll(elements => elements.filter(e => e.getClientRects().length).filter(e => {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      return r.left < -1 || r.right > innerWidth + 1 || (['hidden', 'clip'].includes(s.overflowY) && e.scrollHeight > e.clientHeight + 1);
    }).map(e => e.id || e.tagName));
    expect(overflow).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}

test('every theme preserves international geometry and local dark violet form', async ({ page }) => {
  await page.goto('/test/international.html');
  const selectors = ['#intl-ar', '#intl-ruby', '#intl-name', '#intl-header-nav', '#intl-table'];
  const before = await page.locator(selectors.join(',')).evaluateAll(elements => elements.map(e => {
    const r = e.getBoundingClientRect(); return [r.left, r.width, r.height];
  }));
  for (const mode of ['light', 'dark', 'auto']) for (const palette of ['blue', 'green', 'violet', 'orange']) {
    await page.locator('html').evaluate((e, state) => { e.dataset.mode = state.mode; e.dataset.palette = state.palette; }, { mode, palette });
    const after = await page.locator(selectors.join(',')).evaluateAll(elements => elements.map(e => {
      const r = e.getBoundingClientRect(); return [r.left, r.width, r.height];
    }));
    expect(after).toEqual(before);
    await expect(page.locator('html')).toHaveCSS('direction', 'rtl');
    await expect(page.locator('#intl-name')).toHaveCSS('color-scheme', /^(?:dark only|only dark)$/);
    expect(await page.locator('#intl-name').evaluate(e => getComputedStyle(e).getPropertyValue('--declass-accent-hue').trim())).toBe('300');
  }
});

test('optional hyphenation accepts language metadata without imposing dictionaries on framework prose', async ({ page }, testInfo) => {
  await page.goto('/test/international.html');
  const observations = await page.evaluate(() => {
    const probe = document.createElement('p');
    probe.style.cssText = 'inline-size:12ch;overflow-wrap:normal;word-break:normal;direction:ltr';
    document.body.append(probe);
    try {
      return [['de', 'Silbentrennung Donaudampfschifffahrt'], ['en', 'internationalization representation']].map(([language, text]) => {
        probe.lang = language!; probe.textContent = text!;
        probe.style.hyphens = 'manual'; const manualWidth = probe.scrollWidth;
        probe.style.hyphens = 'auto';
        return { language, accepted: getComputedStyle(probe).hyphens, manualWidth, autoWidth: probe.scrollWidth };
      });
    } finally { probe.remove(); }
  });
  expect(observations.map(sample => sample.accepted)).toEqual(['auto', 'auto']);
  await testInfo.attach('hyphenation-observations', { body: JSON.stringify(observations, null, 2), contentType: 'application/json' });
});

test('RTL overlays and real print-media styles retain document semantics', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/test/international.html');
  for (const selector of ['#intl-dialog', '#intl-popover']) {
    const overlay = page.locator(selector);
    await overlay.evaluate(e => e instanceof HTMLDialogElement ? e.showModal() : (e as HTMLElement).showPopover());
    await expect(overlay).toBeVisible();
    await expect(overlay).toHaveCSS('direction', 'rtl');
    await expect(overlay.locator('button')).toHaveCSS('direction', 'rtl');
    expect(await overlay.evaluate(e => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1; })).toBe(true);
    await overlay.evaluate(e => e instanceof HTMLDialogElement ? e.close() : (e as HTMLElement).hidePopover());
  }
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('html')).toHaveCSS('direction', 'rtl');
  await expect(page.locator('#intl-pre')).toHaveCSS('direction', 'ltr');
  await expect(page.locator('#intl-pre')).toHaveCSS('white-space', 'pre-wrap');
  await expect(page.locator('#intl-name')).toHaveCSS('color-scheme', /^(?:light only|only light)$/);
  await expect(page.locator('#intl-header-nav')).toBeHidden();
  await expect(page.locator('#intl-heading')).toBeVisible();
  await expect(page.getByText('INTL-DOCUMENT-END')).toBeVisible();
  await expect(page.locator('#intl-bdi')).toHaveCSS('unicode-bidi', /isolate/);
  const first = await page.locator('#intl-first-cell').boundingBox();
  const second = await page.locator('#intl-second-cell').boundingBox();
  expect(first!.x).toBeGreaterThan(second!.x);
  await expect(page.locator('#intl-rt')).toBeVisible();
});
