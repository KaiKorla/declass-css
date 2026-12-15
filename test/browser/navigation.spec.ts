import { expect, test } from '@playwright/test';
import { colors, palettes, setTheme, type Palette } from '../helpers/colors';

for (const mode of ['light', 'dark'] as const) {
  for (const palette of Object.keys(palettes) as Palette[]) {
    test(`header link states remain readable in ${mode}/${palette}`, async ({ page, browserName }) => {
      await page.goto('/test/responsive-navigation.html');
      await setTheme(page, mode, palette);
      const linkTab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
      const navigation = page.getByRole('navigation', { name: 'Primary' });
      const current = navigation.getByRole('link', { name: 'Guides' });
      const regular = navigation.getByRole('link', { name: 'About' });
      const menu = page.locator('header summary');

      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 900 });
        if (width === 320) await menu.press('Enter');
        await expect(current).toHaveAttribute('aria-current', 'page');
        await expect(current).toHaveCSS('text-decoration-line', 'none');
        await expect(regular).toHaveCSS('text-decoration-line', 'none');
        await expect(current).toHaveCSS('font-weight', '700');
        await expect(current).toHaveCSS('border-top-left-radius', '4px');
        await expect(page.getByRole('link', { name: 'Read the help guide' })).toHaveCSS('text-decoration-line', 'underline');

        const resting = await colors(regular);
        expect(resting.foreground).toEqual(resting.tokens.fg);
        expect(resting.contrast).toBeGreaterThanOrEqual(4.5);
        await regular.hover();
        const hover = await colors(regular);
        expect(hover.background).toEqual(hover.tokens['surface-alt']);
        expect(hover.contrast).toBeGreaterThanOrEqual(4.5);
        for (const hovered of [false, true]) {
          if (hovered) await current.hover();
          const active = await colors(current);
          expect(active.background).toEqual(active.tokens.accent);
          expect(active.foreground).toEqual(active.tokens['on-accent']);
          expect(active.contrast).toBeGreaterThanOrEqual(4.5);
          expect(active.ratios.focus).toBeGreaterThanOrEqual(3);
        }

        const controls = page.locator('header nav').locator('a[href]:visible, summary:visible');
        for (const control of await controls.all()) {
          const box = await control.boundingBox();
          expect(box!.width).toBeGreaterThanOrEqual(44);
          expect(box!.height).toBeGreaterThanOrEqual(44);
        }
        await (width === 320 ? menu : page.getByRole('link', { name: 'Example home' })).focus();
        await page.keyboard.press(linkTab);
        await expect(current).toBeFocused();
        await expect(current).toHaveCSS('outline-style', 'solid');
        await expect(current).toHaveCSS('outline-width', '3px');
      }
    });
  }
}

for (const [variant, stylesheet] of [
  ['modular', '/src/semantic.css'], ['readable', '/build/declass.css'], ['minified', '/build/declass.min.css'],
] as const) {
  test(`responsive landmarks expose one variant per group: ${variant}`, async ({ page, browserName }) => {
    await page.route('**/test/responsive-navigation.html', async route => {
      const response = await route.fetch();
      const html = await response.text();
      expect(html).toContain('href="../src/semantic.css"');
      await route.fulfill({ response, body: html.replace('href="../src/semantic.css"', `href="${stylesheet}"`) });
    });
    await page.setViewportSize({ width: 1089, height: 900 });
    await page.goto('/test/responsive-navigation.html');
    const header = page.locator('body > header');
    const primary = page.locator('header > nav[aria-label="Primary"]');
    const inline = primary.first();
    const mobile = primary.last();
    const social = page.getByRole('navigation', { name: 'Social' });
    const details = mobile.locator('details');
    const menu = details.locator('summary');
    const panel = details.locator('ul');
    const logo = page.getByRole('link', { name: 'Example home' });

    await expect(inline).toBeVisible();
    await expect(mobile).toHaveCSS('display', 'none');
    await expect(social.getByRole('link')).toHaveCount(4);
    await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(1);
    const [brandBox, primaryBox, socialBox] = await Promise.all([
      logo.boundingBox(), inline.boundingBox(), social.boundingBox(),
    ]);
    expect(brandBox!.x).toBeLessThan(primaryBox!.x);
    expect(primaryBox!.x).toBeLessThan(socialBox!.x);
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).not.toHaveCSS('clip-path', 'none');
    await skip.focus();
    await expect(skip).toHaveCSS('clip-path', 'none');
    await skip.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();

    for (const width of [1088, 320]) {
      await page.setViewportSize({ width, height: 600 });
      await expect(inline).toHaveCSS('display', 'none');
      await expect(social.getByRole('link')).toHaveCount(4);
      await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(1);
      const [brand, icons, toggle] = await Promise.all([
        logo.boundingBox(), social.boundingBox(), menu.boundingBox(),
      ]);
      expect(brand!.x).toBeLessThan(icons!.x);
      expect(icons!.x + icons!.width).toBeLessThanOrEqual(toggle!.x);
      expect(Math.abs(brand!.y - icons!.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(icons!.y - toggle!.y)).toBeLessThanOrEqual(1);
    }
    await expect(menu).toHaveAccessibleName('Menu');
    await expect(menu).toHaveCSS('display', 'grid');
    await expect(menu).toHaveCSS('list-style-type', 'none');
    await expect(page.getByRole('link', { name: 'Guides' })).toHaveCount(0);
    await menu.press('Enter');
    await expect(menu).toBeFocused();
    await expect(menu).toHaveCSS('outline-style', 'solid');
    await expect(details).toHaveAttribute('open', '');
    await expect(page.getByRole('link', { name: 'Guides' })).toHaveCount(1);

    const root = page.locator('html');
    const firstLink = panel.getByRole('link', { name: 'Guides' });
    const links = panel.getByRole('link');
    const checkPanel = async (direction: 'ltr' | 'rtl') => {
      await expect(panel).toHaveCSS('position', 'absolute');
      expect(await panel.evaluate(list => list instanceof HTMLElement && list.offsetParent === list.closest('header'))).toBe(true);
      const [panelBox, headerBox, menuBox] = await Promise.all([
        panel.boundingBox(), header.boundingBox(), menu.boundingBox(),
      ]);
      const bounds = panelBox!;
      const masthead = headerBox!;
      const trigger = menuBox!;
      const { viewport, height, gutter, rem } = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        height: document.documentElement.clientHeight,
        gutter: parseFloat(getComputedStyle(document.body).paddingInlineStart),
        rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
      }));
      expect(bounds.x).toBeGreaterThanOrEqual(gutter - 1);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport - gutter + 1);
      const panelEnd = direction === 'ltr' ? bounds.x + bounds.width : bounds.x;
      const triggerEnd = direction === 'ltr' ? trigger.x + trigger.width : trigger.x;
      expect(Math.abs(panelEnd - triggerEnd)).toBeLessThanOrEqual(1);
      expect(Math.abs(bounds.y - (masthead.y + masthead.height))).toBeLessThanOrEqual(1);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(height + 1);
      return { bounds, masthead, available: viewport - 2 * gutter, cap: 24 * rem };
    };

    // Sample CSS viewport sizes from a 1280 × 960 window at higher page zoom.
    // Actual browser page zoom is qualified separately in native Safari.
    const zoomViewports = [2, 2.5, 3, 4].map(scale => ({
      width: Math.floor(1280 / scale), height: Math.floor(960 / scale),
    }));
    for (const direction of ['ltr', 'rtl'] as const) {
      await root.evaluate((element, value) => element.setAttribute('dir', value), direction);
      for (const height of [600, 385, 384, 240]) {
        await page.setViewportSize({ width: 768, height });
        const { bounds, cap } = await checkPanel(direction);
        expect(bounds.width).toBeLessThan(cap);
      }
      for (const viewport of zoomViewports) {
        await page.setViewportSize(viewport);
        await checkPanel(direction);
      }
    }
    await root.evaluate(element => element.setAttribute('dir', 'ltr'));
    await firstLink.evaluate(element => { element.textContent = 'LongNavigationLabel'.repeat(8); });
    for (const width of [768, 320]) {
      await page.setViewportSize({ width, height: 600 });
      const { bounds, cap, available } = await checkPanel('ltr');
      expect(Math.abs(bounds.width - Math.min(cap, available))).toBeLessThanOrEqual(1);
      expect(await panel.evaluate(list => list.scrollWidth <= list.clientWidth + 1)).toBe(true);
    }
    await links.first().evaluate(element => { element.textContent = 'Guides'; });

    // Keep the masthead at the viewport start while the document is scrolled.
    await page.addStyleTag({ content: 'body > header { position: sticky; inset-block-start: 0; z-index: 1; }' });
    for (const direction of ['ltr', 'rtl'] as const) {
      await root.evaluate((element, value) => element.setAttribute('dir', value), direction);
      await page.setViewportSize({ width: 280, height: 240 });
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const { bounds, masthead } = await checkPanel(direction);
      const brand = (await logo.boundingBox())!;
      const trigger = (await menu.boundingBox())!;
      expect(trigger.y).toBeGreaterThanOrEqual(brand.y + brand.height);
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
      expect(Math.abs(masthead.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(bounds.y + bounds.height - 240)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(280);
    }
    expect(await panel.evaluate(list => list.scrollHeight > list.clientHeight)).toBe(true);
    await menu.focus();
    const linkTab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
    const linkCount = await links.count();
    for (let index = 0; index < linkCount; index++) {
      await page.keyboard.press(linkTab);
      if (index === 0 && await panel.evaluate(list => document.activeElement === list)) {
        // Some engines first focus the overflowing list as a native scroll stop.
        await expect(panel).toHaveCSS('outline-style', 'solid');
        await page.keyboard.press(linkTab);
      }
      await expect(links.nth(index)).toBeFocused();
    }
    await expect(links.last()).toHaveCSS('outline-style', 'solid');
    await expect(links.last()).toBeInViewport({ ratio: 1 });
    expect(await panel.evaluate(list => list.scrollTop)).toBeGreaterThan(0);
    await menu.press('Space');
    await expect(panel).toBeHidden();
    await menu.press('Space');
    await expect(details).toHaveAttribute('open', '');

    await page.setViewportSize({ width: 1280, height: 960 });
    await expect(mobile).toBeHidden();
    await expect(inline).toBeVisible();
    await expect(page.getByRole('link', { name: 'Guides' })).toHaveCount(1);
    await page.setViewportSize({ width: 320, height: 600 });
    await expect(details).toHaveAttribute('open', '');
    await logo.evaluate(element => element.remove());
    await expect(menu).toBeVisible();
    await expect(social.getByRole('link')).toHaveCount(4);

    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('body > header')).toBeHidden();
    await expect(inline).toBeHidden();
    await expect(page.locator('header > nav[aria-label="Social"]')).toBeHidden();
    await expect(mobile).toBeHidden();

    await page.emulateMedia({ media: 'screen' });
    await page.setViewportSize({ width: 1280, height: 900 });
    await inline.evaluate(element => element.remove());
    await social.evaluate(element => element.remove());
    await expect(menu).toBeVisible();
    await expect(panel).toBeVisible();
  });
}

for (const width of [320, 768, 1280]) {
  for (const direction of ['ltr', 'rtl']) {
    test(`${width}px ${direction}: navigation wraps while document containers retain normal flow`, {
      tag: width === 320 && direction === 'ltr' ? ['@platform'] : [],
    }, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/examples/demo.html');
      await page.locator('html').evaluate((root, dir) => { root.setAttribute('dir', dir); }, direction);
      await expect(page.locator('body > header > nav > ul')).toHaveCSS('display', 'flex');
      await expect(page.locator('body > header > nav > ul')).toHaveCSS('flex-wrap', 'wrap');
      await expect(page.locator('body > header > nav a').first()).toHaveCSS('text-decoration-line', 'none');
      for (const selector of ['#writing nav > ul', '#scope-both nav > ul', '#writing nav > ul ul']) {
        await expect(page.locator(selector)).toHaveCSS('display', 'block');
      }
      const flow = await page.evaluate(() => {
        const root = document.documentElement;
        return { overflow: root.scrollWidth > innerWidth + 1,
          listMarkers: getComputedStyle(document.querySelector('body > header > nav > ul')!).listStyleType,
          links: [...document.querySelectorAll('nav a[href]')].map(element => {
            const box = element.getBoundingClientRect();
            return { left: box.left, right: box.right, height: box.height, clipped: element.scrollWidth > element.clientWidth + 1 };
          }),
          containers: [...document.querySelectorAll('article,section,aside:not([popover]),header')]
            .map(element => getComputedStyle(element).display) };
      });
      expect(flow.overflow).toBe(false);
      expect(flow.listMarkers).not.toBe('none');
      for (const link of flow.links) {
        expect(link.left).toBeGreaterThanOrEqual(-1);
        expect(link.right).toBeLessThanOrEqual(width + 1);
        expect(link.height).toBeGreaterThanOrEqual(44);
        expect(link.clipped).toBe(false);
      }
      expect(flow.containers.every(display => display === 'block')).toBe(true);
      const originalWidth = await page.locator('body').evaluate(element => element.getBoundingClientRect().width);
      const originalMainWidth = await page.locator('body > main').evaluate(element => element.getBoundingClientRect().width);
      await page.addStyleTag({ content: ':root { --declass-content-width: 30ch; }' });
      expect(await page.locator('body').evaluate(element => element.getBoundingClientRect().width)).toBeCloseTo(originalWidth, 1);
      const narrowed = await page.locator('body > main').evaluate(element => element.getBoundingClientRect().width);
      expect(narrowed).toBeLessThanOrEqual(originalMainWidth + 1);
      if (width >= 768) expect(narrowed).toBeLessThan(originalMainWidth);
      await page.locator('h1').evaluate(element => { element.textContent = 'OversizedHeadingWithoutBreaks'.repeat(12); });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    });
  }
}
