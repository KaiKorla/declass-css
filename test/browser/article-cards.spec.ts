import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ javaScriptEnabled: false });

const cardLayouts = [[320, 1], [720, 2], [1440, 3]] as const;

async function openCardFixture(page: Page, stylesheet: string) {
  await page.route('**/test/article-cards.html', async route => {
    const response = await route.fetch();
    const html = await response.text();
    expect(html).toContain('href="../src/semantic.css"');
    await route.fulfill({ response, body: html.replace('href="../src/semantic.css"', `href="${stylesheet}"`) });
  });
  await page.goto('/test/article-cards.html');
}

async function measureCardLists(lists: Locator) {
  return lists.evaluateAll(elements => elements.map(list => {
    const bounds = list.getBoundingClientRect();
    const style = getComputedStyle(list);
    const cards = [...list.querySelectorAll(':scope > li > article')].map(card => {
      const box = card.getBoundingClientRect();
      return {
        width: box.width,
        top: box.top,
        offset: style.direction === 'rtl' ? bounds.right - box.right : box.left - bounds.left,
      };
    });
    return { width: bounds.width, gap: parseFloat(style.columnGap), preferredWidth: 18 * parseFloat(style.fontSize), cards };
  }));
}

function expectCardTracks(collection: Awaited<ReturnType<typeof measureCardLists>>[number], columns: number) {
  const { width, gap, preferredWidth, cards } = collection;
  const columnWidth = Math.min(width, preferredWidth);
  const firstRow = cards.filter(card => Math.abs(card.top - cards[0].top) < 1);
  expect(firstRow).toHaveLength(Math.min(columns, cards.length));
  for (const [index, card] of cards.entries()) {
    const offset = (index % columns) * (columnWidth + gap);
    expect(Math.abs(card.width - columnWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(card.offset - offset)).toBeLessThanOrEqual(1);
  }
}

for (const [variant, stylesheet] of [
  ['modular', '/src/semantic.css'], ['readable', '/build/declass.css'], ['minified', '/build/declass.min.css'],
] as const) {
  test(`article collections reflow and print in document order: ${variant}`, async ({ page }) => {
    await openCardFixture(page, stylesheet);
    const list = page.getByRole('list', { name: 'Articles', exact: true });
    const cards = list.locator(':scope > li > article');
    const items = list.getByRole('listitem');
    await expect(items).toHaveCount(4);
    await expect(items.first()).not.toHaveCSS('list-style-type', 'none');
    const transparent = 'rgba(0, 0, 0, 0)';
    expect(await items.evaluateAll(elements =>
      elements.map(element => getComputedStyle(element, '::marker').color),
    )).toEqual(Array(4).fill(transparent));

    const preview = cards.first().getByRole('img');
    await expect(preview).toBeVisible();
    await expect(preview).toHaveCSS('object-fit', 'cover');
    await expect(preview).toHaveCSS('border-top-left-radius', '4px');
    await expect(cards.nth(1).locator('img')).toHaveCount(0);
    for (const [width, columns] of cardLayouts) {
      await page.setViewportSize({ width, height: 900 });
      await expect(list).toHaveCSS('display', 'grid');
      const image = await preview.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        const card = element.closest('article')!;
        const style = getComputedStyle(card);
        const available = card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        return { width: bounds.width, height: bounds.height, available };
      });
      expect(Math.abs(image.width - image.available)).toBeLessThan(1);
      expect(Math.abs(image.height - image.width * 9 / 16)).toBeLessThan(1);
      const boxes = await cards.evaluateAll(elements => elements.map(element => ({
        top: element.getBoundingClientRect().top,
        bottom: element.getBoundingClientRect().bottom,
        footer: element.querySelector('footer')!.getBoundingClientRect().bottom,
      })));
      const firstRow = boxes.filter(box => Math.abs(box.top - boxes[0].top) < 1);
      expect(firstRow).toHaveLength(columns);
      for (const box of firstRow) {
        expect(Math.abs(box.bottom - firstRow[0].bottom)).toBeLessThan(1);
        expect(Math.abs(box.footer - firstRow[0].footer)).toBeLessThan(1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }

    for (const name of ['Ordinary links', 'Mixed reading list', 'Nested articles']) {
      const ordinary = page.getByRole('list', { name, exact: true });
      await expect(ordinary).toHaveCSS('display', 'block');
      expect(await ordinary.getByRole('listitem').first().evaluate(element =>
        getComputedStyle(element, '::marker').color)).not.toBe(transparent);
    }
    const standalone = page.locator('#standalone');
    await expect(standalone).toHaveCSS('display', 'block');
    const standaloneImage = standalone.getByRole('img');
    await expect(standaloneImage).toHaveCSS('width', '160px');
    await expect(standaloneImage).toHaveCSS('height', '80px');
    await expect(standaloneImage).toHaveCSS('object-fit', 'fill');
    await expect(standaloneImage).toHaveCSS('border-top-left-radius', '0px');
    await expect(page.getByRole('list', { name: 'Mixed reading list' }).locator('article')).toHaveCSS('display', 'block');
    const textItem = page.getByRole('list', { name: 'Mixed bare text' }).getByRole('listitem').last();
    await expect(textItem).toHaveCSS('grid-column-start', '1');
    await expect(textItem).toHaveCSS('grid-column-end', '-1');
    await expect(textItem).not.toHaveCSS('list-style-type', 'none');
    expect(await textItem.evaluate(element =>
      getComputedStyle(element, '::marker').color)).not.toBe(transparent);

    // Fit columns to main even when a wide viewport has a narrow content region.
    await page.locator('html').evaluate(root => { root.style.setProperty('--declass-main-width', '32rem'); });
    const narrow = await cards.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
    expect(narrow[1]).toBeGreaterThan(narrow[0]);

    await page.emulateMedia({ media: 'print' });
    await expect(list).toHaveCSS('display', 'block');
    await expect(cards.first()).toHaveCSS('display', 'block');
    await expect(preview).toHaveCSS('object-fit', 'contain');
    expect(await items.first().evaluate(element =>
      getComputedStyle(element, '::marker').color)).not.toBe(transparent);
    for (const card of await cards.all()) await expect(card.locator('footer a')).toBeVisible();
    const printed = await cards.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
    expect(printed).toEqual([...printed].sort((a, b) => a - b));
    expect(new Set(printed).size).toBe(4);
  });

  test(`sparse article collections keep card widths and inline-start alignment: ${variant}`, async ({ page }) => {
    await openCardFixture(page, stylesheet);
    const lists = page.getByRole('list', { name: /^(Articles|One article|Two articles)$/ });
    const footerLink = page.getByRole('link', { name: 'Read the illustrated article' });
    for (const direction of ['ltr', 'rtl'] as const) {
      await page.locator('html').evaluate((root, direction) => root.setAttribute('dir', direction), direction);
      for (const [width, columns] of cardLayouts) {
        await page.setViewportSize({ width, height: 900 });
        const collections = await measureCardLists(lists);
        expect(collections.map(collection => collection.cards.length)).toEqual([4, 1, 2]);
        for (const collection of collections) expectCardTracks(collection, columns);
      }

      // Check the rendered text against the footer edge in both directions.
      const offset = await footerLink.evaluate((link, direction) => {
        const footer = link.parentElement!.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(link);
        const text = range.getBoundingClientRect();
        return {
          start: direction === 'rtl' ? footer.right - text.right : text.left - footer.left,
          remaining: footer.width - text.width,
        };
      }, direction);
      expect(offset.remaining).toBeGreaterThan(1);
      expect(Math.abs(offset.start)).toBeLessThanOrEqual(1);
    }
  });

  test(`an outer aside changes the available columns while preserving card widths: ${variant}`, async ({ page }) => {
    await openCardFixture(page, stylesheet);
    const root = page.locator('html');
    const main = page.getByRole('main');
    const aside = page.locator('body > aside');
    const list = page.getByRole('list', { name: 'Articles', exact: true });
    await root.evaluate(element => element.style.setProperty('--declass-font-size-base', '1.25rem'));
    const asideMarkup = await aside.evaluate(element => {
      element.removeAttribute('hidden');
      element.remove();
      return element.outerHTML;
    });

    for (const direction of ['ltr', 'rtl']) {
      await root.evaluate((element, direction) => element.setAttribute('dir', direction), direction);
      // Viewport width, then expected columns without and with the aside.
      for (const [width, singleColumns, pairedColumns] of [
        [320, 1, 1], [959, 2, 2], [960, 2, 1], [1152, 2, 2], [1440, 3, 2],
      ]) {
        await page.setViewportSize({ width, height: 900 });
        const [single] = await measureCardLists(list);
        await main.evaluate((element, markup) => element.insertAdjacentHTML('afterend', markup), asideMarkup);
        const [paired] = await measureCardLists(list);
        await aside.evaluate(element => element.remove());

        expectCardTracks(single, singleColumns);
        expectCardTracks(paired, pairedColumns);
        expect(Math.abs(single.cards[0].width - paired.cards[0].width)).toBeLessThanOrEqual(1);
        if (width >= 960) expect(paired.width).toBeLessThan(single.width);
        else expect(Math.abs(single.width - paired.width)).toBeLessThanOrEqual(1);
      }
    }
  });
}
