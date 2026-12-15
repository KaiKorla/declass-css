import { expect, test } from '@playwright/test';

for (const width of [320, 768, 1280]) {
  for (const direction of ['ltr', 'rtl']) {
    test(`${width}px ${direction}: mixed text, figures, forms and nested navigation keep their spacing`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/test/layout.html');
      await page.locator('html').evaluate((root, dir) => root.setAttribute('dir', dir), direction);
      await expect(page.locator('#layout-figure img')).toHaveJSProperty('complete', true);
      const sample = await page.evaluate(() => {
        const element = (selector: string) => document.querySelector<HTMLElement>(selector)!;
        const box = (selector: string) => element(selector).getBoundingClientRect();
        const gap = (before: string, after: string) => box(after).top - box(before).bottom;
        const textBounds = (node: Node) => {
          const text = node.textContent!;
          const range = document.createRange();
          range.setStart(node, text.search(/\S/)); range.setEnd(node, text.trimEnd().length);
          return range.getBoundingClientRect();
        };
        const texts = [...element('#layout-mixed').childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.textContent!.trim());
        const em = parseFloat(getComputedStyle(document.body).fontSize);
        const image = element('#layout-figure img') as HTMLImageElement;
        const boundary = element('#layout-hidden');
        const hidden = [...boundary.querySelectorAll('[hidden]')];
        const snapshot = () => [boundary, element('#layout-hidden h2'), element('#layout-hidden p'), element('#layout-after-hidden')]
          .map(node => { const rect = node.getBoundingClientRect(); return [rect.top, rect.bottom, rect.height]; });
        const before = snapshot();
        hidden.forEach(node => node.remove());
        const after = snapshot();
        boundary.prepend(hidden[0]!); boundary.append(hidden[1]!);
        const range = document.createRange(); range.selectNodeContents(element('#layout-wrapped'));
        const lines = new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size;
        const separate = (nodes: Element[]) => nodes.every((node, index) => {
          if (!index) return true;
          const a = nodes[index - 1]!.getBoundingClientRect(), b = node.getBoundingClientRect();
          return b.top >= a.bottom - 1 || b.right <= a.left + 1 || b.left >= a.right - 1;
        });
        const lists = [element('#layout-header-unordered'), element('#layout-header-ordered')];
        return { em,
          leading: box('#layout-mixed-heading').top - textBounds(texts[0]!).bottom,
          trailing: textBounds(texts[1]!).top - box('#layout-mixed-paragraph').bottom,
          siblingGap: gap('#layout-sibling-before', '#layout-sibling-after'),
          image: { loaded: image.complete && image.naturalWidth > 0,
            fits: image.getBoundingClientRect().width <= box('#layout-figure').width + 1,
            captionFollows: box('#layout-figure figcaption').top >= image.getBoundingClientRect().bottom,
            afterGap: gap('#layout-figure figcaption', '#layout-after-figure') },
          formGaps: [gap('#layout-start-input', '#layout-after-form'), gap('#layout-before-form', '#layout-form-end label'),
            gap('#layout-end-input', '#layout-hidden h2')],
          hiddenBoundaryDifferences: before.flatMap((rect, index) => rect.map((value, axis) => Math.abs(value - after[index]![axis]!))),
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
          linksFit: [...document.querySelectorAll('nav a')].every(node => {
            const rect = node.getBoundingClientRect();
            return rect.left >= -1 && rect.right <= innerWidth + 1 && node.scrollWidth <= node.clientWidth + 1;
          }),
          separateLists: lists.every(list => separate([...list.children]) && separate([...list.querySelectorAll('li > ul > li, li > ol > li')])),
          lines, nestedFollows: box('#layout-nested').top >= box('#layout-wrapped').bottom,
          standaloneVertical: box('#layout-standalone > li:nth-child(2)').top >= box('#layout-standalone > li:first-child').bottom,
          nestedInside: lists.every(list => {
            const nested = list.querySelector('li li a')!.getBoundingClientRect(), outer = list.getBoundingClientRect();
            return nested.left >= outer.left - 1 && nested.right <= outer.right + 1;
          }),
          contentFits: [...document.querySelectorAll('main h2,main h3,main p,main input,main img,figcaption')]
            .every(node => {
              const rect = node.getBoundingClientRect(), style = getComputedStyle(node);
              return rect.left >= -1 && rect.right <= innerWidth + 1 &&
                !(['hidden', 'clip'].includes(style.overflowY) && node.scrollHeight > node.clientHeight + 1);
            }),
        };
      });
      expect(sample.leading).toBeGreaterThanOrEqual(sample.em);
      expect(sample.trailing).toBeGreaterThanOrEqual(sample.em * .5);
      expect(sample.siblingGap).toBeGreaterThanOrEqual(sample.em);
      expect(sample.siblingGap).toBeLessThan(sample.em * 4);
      expect(sample.image.loaded).toBe(true);
      expect(sample.image.fits).toBe(true);
      expect(sample.image.captionFollows).toBe(true);
      expect(sample.image.afterGap).toBeGreaterThanOrEqual(sample.em * .5);
      for (const gap of sample.formGaps) expect(gap).toBeGreaterThanOrEqual(sample.em * .5);
      for (const delta of sample.hiddenBoundaryDifferences) expect(delta).toBeLessThanOrEqual(1);
      expect(sample.overflow).toBe(false);
      expect(sample.linksFit).toBe(true);
      expect(sample.separateLists).toBe(true);
      expect(sample.lines).toBeGreaterThan(1);
      expect(sample.nestedFollows).toBe(true);
      expect(sample.standaloneVertical).toBe(true);
      expect(sample.nestedInside).toBe(true);
      expect(sample.contentFits).toBe(true);
    });
  }
}

test('mixed-content spacing assertions detect the previously reviewed edge-reset regression', async ({ page }) => {
  await page.goto('/test/layout.html');
  await page.addStyleTag({ content: '@layer structure { :where(article) > :where(:first-child) { margin-block-start: 0; } :where(article) > :where(:last-child) { margin-block-end: 0; } }' });
  const broken = await page.locator('#layout-mixed').evaluate(element => {
    const nodes = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.textContent!.trim());
    const bounds = (node: Node) => {
      const range = document.createRange(), text = node.textContent!;
      range.setStart(node, text.search(/\S/)); range.setEnd(node, text.trimEnd().length);
      return range.getBoundingClientRect();
    };
    return { em: parseFloat(getComputedStyle(document.body).fontSize),
      leading: element.querySelector('h2')!.getBoundingClientRect().top - bounds(nodes[0]!).bottom,
      trailing: bounds(nodes[1]!).top - element.querySelector('p')!.getBoundingClientRect().bottom };
  });
  expect(broken.leading).toBeLessThan(broken.em);
  expect(broken.trailing).toBeLessThan(broken.em * .5);
});
