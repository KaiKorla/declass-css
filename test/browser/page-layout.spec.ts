import { expect, test, type Page } from '@playwright/test';

test.use({ javaScriptEnabled: false });

async function configure(page: Page, tokens: Record<string, string>) {
  await page.evaluate(tokens => {
    for (const [name, value] of Object.entries(tokens)) document.documentElement.style.setProperty(name, value);
  }, tokens);
}

async function geometry(page: Page) {
  return page.evaluate(() => {
    const measure = (selector: string) => {
      const element = document.querySelector(selector)!;
      const rect = element.getBoundingClientRect(), style = getComputedStyle(element);
      const innerWidth = rect.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return { width: rect.width, innerWidth, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
        paddingBlockStart: parseFloat(style.paddingBlockStart), paddingBlockEnd: parseFloat(style.paddingBlockEnd),
        display: style.display, position: style.position, column: style.gridColumnStart };
    };
    const body = measure('body'), style = getComputedStyle(document.body);
    const left = body.left + parseFloat(style.paddingLeft), right = body.right - parseFloat(style.paddingRight);
    return { body, available: right - left, center: (left + right) / 2,
      rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
      header: measure('body > header'), main: measure('body > main'),
      aside: document.querySelector('body > aside:not([popover])') ? measure('body > aside:not([popover])') : null,
      nested: measure('main aside'), footer: measure('body > footer'), skip: measure('body > a'),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
}

function near(actual: number, expected: number) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1);
}

for (const [variant, stylesheet] of [
  ['modular', '/src/semantic.css'], ['readable', '/build/declass.css'], ['minified', '/build/declass.min.css'],
] as const) {
  test.describe(`page foundation: ${variant}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.route('**/test/page-layout.html', async route => {
        const response = await route.fetch();
        const html = await response.text();
        expect(html).toContain('href="../src/semantic.css"');
        await route.fulfill({ response, body: html.replace('href="../src/semantic.css"', `href="${stylesheet}"`) });
      });
      await page.goto('/test/page-layout.html');
    });

    test('independent chrome, stacked and desktop regions, and optional aside @platform', async ({ page }) => {
      await expect(page.locator('script, style, [class], [style]')).toHaveCount(0);
      await expect(page.locator('body > footer')).toHaveCSS('text-align', 'center');
      for (const width of [320, 959, 960, 1600]) {
        await page.setViewportSize({ width, height: 1000 });
        const desktop = width >= 960;
        for (const direction of ['ltr', 'rtl']) {
          await page.locator('html').evaluate((element, direction) => element.setAttribute('dir', direction), direction);
          const sample = await geometry(page), content = Math.min(sample.available, 75 * sample.rem);
          const aside = sample.aside!, space = 2 * sample.rem;
          const gap = desktop ? space : 0;
          expect(sample.body.display).toBe('grid');
          for (const chrome of [sample.header, sample.footer]) {
            near(chrome.left, sample.body.left);
            near(chrome.right, sample.body.right);
            near(chrome.innerWidth, sample.available);
          }
          near(aside.width, Math.min(content, 15 * sample.rem));
          near(sample.main.width, desktop ? content - gap - aside.width : content);
          expect(sample.footer.top - aside.bottom).toBeGreaterThanOrEqual(space - 1);
          if (desktop) {
            near(aside.left - sample.main.right, gap);
            near((sample.main.left + aside.right) / 2, sample.center);
            near(aside.top - sample.header.bottom, space);
            near(sample.main.top, aside.top);
            near(sample.main.paddingBlockStart, 0);
            near(sample.main.paddingBlockEnd, 0);
            expect(sample.footer.top - sample.main.bottom).toBeGreaterThanOrEqual(space - 1);
            expect(aside.top).toBeLessThan(sample.main.bottom);
            expect(aside.bottom).toBeGreaterThan(sample.main.top);
          } else {
            for (const region of [sample.main, aside]) near((region.left + region.right) / 2, sample.center);
            near(sample.main.top + sample.main.paddingBlockStart - sample.header.bottom, space);
            near(sample.main.paddingBlockEnd, space);
            near(aside.top - sample.main.bottom, space);
          }
          expect(sample.footer.top).toBeGreaterThanOrEqual(Math.max(aside.bottom, sample.main.bottom));
          expect(sample.skip.left).toBeGreaterThanOrEqual(0);
          expect(sample.skip.right).toBeLessThanOrEqual(sample.body.right + 1);
          expect(sample.nested).toMatchObject({ display: 'block', position: 'static', column: 'auto' });
          near(sample.nested.width, sample.main.width);
          expect(sample.overflow).toBeLessThanOrEqual(1);
        }
      }
      await configure(page, { '--declass-content-width': '60rem', '--declass-main-width': '30rem',
        '--declass-aside-width': '15rem', '--declass-nav-width': '50%', '--declass-footer-width': '80%' });
      const capped = await geometry(page);
      near(capped.main.width, 30 * capped.rem);
      near(capped.aside!.width, 15 * capped.rem);
      near((capped.main.left + capped.aside!.right) / 2, capped.center);
      near(capped.header.innerWidth, capped.available * 0.5);
      near(capped.footer.innerWidth, capped.available * 0.8);
      await configure(page, { '--declass-content-width': '50%', '--declass-main-width': '100%',
        '--declass-aside-width': '18.75rem', '--declass-nav-width': '55rem', '--declass-footer-width': '50rem' });
      for (const width of [1280, 1600]) {
        await page.setViewportSize({ width, height: 1000 });
        const remaining = await geometry(page);
        near(remaining.aside!.width, 18.75 * remaining.rem);
        near(remaining.main.width, remaining.available * 0.5 - remaining.aside!.width - 2 * remaining.rem);
        near((remaining.main.left + remaining.aside!.right) / 2, remaining.center);
        near(remaining.header.innerWidth, 55 * remaining.rem);
        near(remaining.footer.innerWidth, 50 * remaining.rem);
      }
      await configure(page, { '--declass-content-width': '8rem', '--declass-aside-width': '15rem' });
      const constrained = await geometry(page);
      near(constrained.main.width, 0);
      near(constrained.aside!.width, 6 * constrained.rem);
      await configure(page, { '--declass-content-width': '50%', '--declass-aside-width': '10rem' });
      await page.setViewportSize({ width: 800, height: 1000 });
      const stacked = await geometry(page);
      near(stacked.main.width, stacked.available * 0.5);
      near(stacked.aside!.width, 10 * stacked.rem);
      await page.setViewportSize({ width: 1600, height: 1000 });
      await page.locator('body > aside:not([popover])').evaluate(element => { element.setAttribute('hidden', ''); });
      await expect(page.locator('body > aside:not([popover])')).toBeHidden();
      const single = await geometry(page);
      near(single.main.width, single.available * 0.5);
      near((single.main.left + single.main.right) / 2, single.center);
      near(single.main.paddingBlockStart, 2 * single.rem);
      near(single.main.paddingBlockEnd, 2 * single.rem);
      await page.locator('body > aside:not([popover])').evaluate(element => element.remove());
      const absent = await geometry(page);
      expect(absent.aside).toBeNull();
      near(absent.main.width, single.main.width);
      near(absent.main.left, single.main.left);
    });

    test('counted sidebar navigation wraps and stays out of print', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 900 });
      const aside = page.locator('#supplement');
      await expect(aside.getByRole('list')).toHaveCSS('display', 'block');
      await aside.evaluate(element => {
        element.setAttribute('aria-label', 'Topics');
        element.innerHTML = `<nav aria-label="Tags">
          <ul>
            <li><a href="#css">CSS <data value="12">(12)</data></a></li>
            <li><a href="#html">HTML <data value="10">(10)</data></a></li>
            <li><a href="#accessibility">Accessibility <data value="8">(8)</data></a></li>
          </ul>
        </nav>`;
      });

      const tags = aside.getByRole('navigation', { name: 'Tags' });
      const list = tags.getByRole('list');
      const items = list.getByRole('listitem');
      const links = tags.getByRole('link');
      await expect(items).toHaveCount(3);
      await expect(links.first()).toHaveAccessibleName('CSS (12)');
      await expect(list).toHaveCSS('display', 'flex');
      await expect(list).toHaveCSS('flex-wrap', 'wrap');
      await expect(items.first()).not.toHaveCSS('list-style-type', 'none');
      await expect(links.first()).toHaveCSS('min-block-size', '44px');
      const tops = await items.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
      near(tops[0], tops[1]);
      expect(tops[2]).toBeGreaterThan(tops[0]);
      expect(await list.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);

      // Meaningful sibling content keeps an aside's ordinary document layout.
      await aside.evaluate(element => {
        const note = document.createElement('p');
        note.textContent = 'Supplemental reading note';
        element.append(note);
      });
      await expect(list).toHaveCSS('display', 'block');
      await aside.getByText('Supplemental reading note').evaluate(element => element.remove());
      await page.emulateMedia({ media: 'print' });
      await expect(aside).toBeHidden();
    });

    test('native overlay measures are independent of the content maximum @platform', async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 1000 });
      for (const mode of ['modal', 'nonmodal', 'popover'] as const) {
        await configure(page, { '--declass-content-width': '25rem' });
        await page.evaluate(mode => {
          const dialog = document.querySelector('dialog')!;
          if (mode === 'popover') document.querySelector<HTMLElement>('[popover]')!.showPopover();
          else if (mode === 'modal') dialog.showModal();
          else dialog.show();
        }, mode);
        const selector = mode === 'popover' ? '[popover]' : 'dialog';
        const measure = () => page.locator(selector).evaluate(element => ({
          width: element.getBoundingClientRect().width, maximum: getComputedStyle(element).maxInlineSize,
          column: getComputedStyle(element).gridColumnStart,
        }));
        await expect(page.locator(selector)).toBeVisible();
        const before = await measure(), mainBefore = (await geometry(page)).main.width;
        await configure(page, { '--declass-content-width': '90rem' });
        const after = await measure();
        expect(after.column).toBe('auto');
        expect(after.maximum).toBe(before.maximum);
        near(after.width, before.width);
        expect((await geometry(page)).main.width).toBeGreaterThan(mainBefore);
        await page.evaluate(mode => {
          if (mode === 'popover') document.querySelector<HTMLElement>('[popover]')!.hidePopover();
          else document.querySelector('dialog')!.close();
        }, mode);
      }
    });

    test('print stacks document regions at full width and omits global chrome @platform', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1000 });
      await configure(page, { '--declass-nav-width': '50%', '--declass-content-width': '30rem',
        '--declass-main-width': '15rem', '--declass-aside-width': '5rem', '--declass-footer-width': '40%' });
      const screen = await geometry(page);
      expect(screen.main.width).toBeLessThan(screen.available);
      await page.emulateMedia({ media: 'print' });
      const print = await geometry(page);
      expect(print.body.display).toBe('block');
      for (const region of [print.main, print.aside!]) {
        near(region.width, print.body.width);
        near(region.left, print.body.left);
      }
      expect(print.aside!.top).toBeGreaterThanOrEqual(print.main.bottom);
      await expect(page.locator('body > header')).toBeHidden();
      await expect(page.getByRole('heading', { name: 'A responsive document', level: 1 })).toBeVisible();
      await expect(page.locator('body > footer')).toBeHidden();
      await expect(page.locator('body > a[href="#main-content"]')).toBeHidden();
      const supplement = page.locator('#supplement');
      await expect(supplement.locator('nav')).toHaveCSS('display', 'none');
      await expect(supplement.locator(':scope > p')).toBeVisible();
      await expect(page.locator('dialog')).toBeHidden();
      await expect(page.locator('[popover]')).toBeHidden();
    });
  });
}
