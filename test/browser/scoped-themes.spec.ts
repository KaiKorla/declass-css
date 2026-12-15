import { expect, test, type Page } from '@playwright/test';
import { colors, palettes, setTheme, type Palette } from '../helpers/colors';

const region = (id: string, attributes = '', children = '') => `<section id="${id}" ${attributes}>
  <h3>${id}</h3><p>Local text and <a href="#scoped-themes">a local link</a>.</p>
  <label for="${id}-input">Value</label><input id="${id}-input" value="Scoped value">
  <input aria-invalid="true" value="Reported error"><input disabled value="Unavailable">
  <label><input type="checkbox" checked> Selected</label><select><option selected>Native choice</option></select>${children}</section>`;

async function addScopes(page: Page) {
  const nested = region('scope-combined', 'data-mode="light" data-palette="violet"',
    region('scope-deep', 'data-mode="dark"', region('scope-auto', 'data-mode="auto"',
      region('scope-auto-palette', 'data-palette="orange"'))));
  await page.locator('main').evaluate((main, html) => {
    main.insertAdjacentHTML('beforeend', html);
  }, `<section id="scopes">${region('scope-plain')}${region('scope-local-palette', 'data-palette="green"')}
    ${region('scope-local-mode', 'data-mode="dark"', nested)}${region('scope-sibling')}</section>`);
}

for (const system of ['light', 'dark'] as const) {
  test.describe(`scopes with ${system} system preference`, () => {
    test.use({ colorScheme: system });
    test('nested modes, palettes, controls and contrast remain independent @platform', async ({ page }) => {
      await page.goto('/examples/demo.html');
      const references: Record<string, Awaited<ReturnType<typeof colors>>> = {};
      for (const mode of ['light', 'dark'] as const) {
        for (const palette of Object.keys(palettes) as Palette[]) {
          await setTheme(page, mode, palette);
          references[`${mode}/${palette}`] = await colors(page.locator('html'));
        }
        for (const palette of ['green', 'violet', 'orange']) {
          for (const status of ['success', 'warning', 'danger', 'info']) {
            expect(references[`${mode}/${palette}`]!.tokens[status]).toEqual(references[`${mode}/blue`]!.tokens[status]);
          }
        }
      }
      await setTheme(page, 'light', 'blue');
      await addScopes(page);
      const scenarios = [
        ['scope-plain', 'light/blue'], ['scope-local-palette', 'light/green'], ['scope-local-mode', 'dark/blue'],
        ['scope-combined', 'light/violet'], ['scope-deep', 'dark/violet'],
        ['scope-auto', `${system}/violet`], ['scope-auto-palette', `${system}/orange`],
      ] as const;
      for (const [id, reference] of scenarios) {
        const scope = page.locator(`#${id}`);
        const actual = await colors(scope);
        const expected = references[reference]!;
        expect(actual.tokens, `${id} semantic tokens`).toEqual(expected.tokens);
        expect(actual.foreground, `${id} painted text`).toEqual(expected.tokens.fg);
        expect(actual.background, `${id} local canvas`).toEqual(expected.tokens.bg);
        expect(actual.link, `${id} link`).toEqual(expected.tokens.accent);
        for (const [name, ratio] of Object.entries(actual.ratios)) {
          expect(ratio, `${id} ${name} contrast`).toBeGreaterThanOrEqual(['focus', 'border-strong'].includes(name) ? 3 : 4.5);
        }
        const controls = await scope.evaluate(element => {
          const input = element.querySelector<HTMLInputElement>('input:not(:disabled)')!;
          const invalid = element.querySelector<HTMLInputElement>('input[aria-invalid]')!;
          const checkbox = element.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
          const select = element.querySelector('select')!;
          const probe = document.createElement('span');
          element.append(probe);
          const token = (name: string) => {
            probe.style.color = `var(--declass-color-${name})`;
            return getComputedStyle(probe).color;
          };
          const sample = { scheme: getComputedStyle(element).colorScheme, inputScheme: getComputedStyle(input).colorScheme,
            selectScheme: getComputedStyle(select).colorScheme, color: getComputedStyle(input).color,
            foreground: token('fg'), background: getComputedStyle(input).backgroundColor, surface: token('surface'),
            border: getComputedStyle(invalid).borderColor, danger: token('danger'),
            opacity: Number(getComputedStyle(element.querySelector(':disabled')!).opacity),
            checked: checkbox.checked, appearance: getComputedStyle(checkbox).appearance,
            accent: getComputedStyle(checkbox).accentColor, expectedAccent: token('accent') };
          probe.remove();
          return sample;
        });
        expect(controls.inputScheme).toBe(controls.scheme);
        expect(controls.selectScheme).toBe(controls.scheme);
        expect(controls.scheme).toContain(reference.split('/')[0]);
        expect(controls.color).toBe(controls.foreground);
        expect(controls.background).toBe(controls.surface);
        expect(controls.border).toBe(controls.danger);
        expect(controls.opacity).toBeGreaterThan(0);
        expect(controls.opacity).toBeLessThan(1);
        expect(controls.checked).toBe(true);
        expect(controls.appearance).not.toBe('none');
        expect(controls.accent).toBe(controls.expectedAccent);
      }
      const sibling = await colors(page.locator('#scope-sibling'));
      const ancestor = await colors(page.locator('#scope-local-mode'));
      await page.locator('#scope-combined').evaluate(element => {
        element.removeAttribute('data-mode'); element.removeAttribute('data-palette');
      });
      expect((await colors(page.locator('#scope-combined'))).tokens).toEqual(references['dark/blue']!.tokens);
      expect(await colors(page.locator('#scope-sibling'))).toEqual(sibling);
      expect(await colors(page.locator('#scope-local-mode'))).toEqual(ancestor);

      await page.locator('#scope-combined').evaluate(element => {
        element.setAttribute('data-mode', 'light'); element.setAttribute('data-palette', 'violet');
      });
      await setTheme(page, 'light', 'orange', 'radios');
      await page.locator('html').evaluate(element => {
        (element as HTMLElement).dataset.mode = 'dark'; (element as HTMLElement).dataset.palette = 'green';
      });
      expect((await colors(page.locator('#scope-plain'))).tokens).toEqual(references['light/orange']!.tokens);
      expect((await colors(page.locator('#scope-local-palette'))).tokens).toEqual(references['light/green']!.tokens);
      expect((await colors(page.locator('#scope-local-mode'))).tokens).toEqual(references['dark/orange']!.tokens);
      expect((await colors(page.locator('#scope-combined'))).tokens).toEqual(references['light/violet']!.tokens);
    });
  });
}

test('public consumer tokens inherit through scopes and inline palette scopes keep semantic text', async ({ page }) => {
  await page.goto('/examples/demo.html');
  await setTheme(page, 'light', 'blue');
  await addScopes(page);
  await page.addStyleTag({ content: ':root { --declass-space-4:19px; --declass-font-body:serif; --declass-color-accent:rgb(17,33,99); --declass-color-fg:rgb(20,30,40); } #scope-local-palette { --declass-color-accent:rgb(99,33,17); }' });
  for (const id of ['scope-plain', 'scope-local-palette', 'scope-local-mode']) {
    const scope = page.locator(`#${id}`);
    const tokens = await scope.evaluate(element => ({
      spacing: getComputedStyle(element).getPropertyValue('--declass-space-4').trim(),
      font: getComputedStyle(element).getPropertyValue('--declass-font-body').trim(),
    }));
    expect(tokens).toEqual({ spacing: '19px', font: 'serif' });
    await expect(scope).toHaveCSS('font-family', 'serif');
  }
  await expect(page.locator('#scope-plain')).toHaveCSS('color', 'rgb(20, 30, 40)');
  await expect(page.locator('#scope-local-mode > p > a')).toHaveCSS('color', 'rgb(17, 33, 99)');
  await expect(page.locator('#scope-local-palette > p > a')).toHaveCSS('color', 'rgb(99, 33, 17)');
  expect((await colors(page.locator('#scope-local-palette'))).tokens.focus).toEqual([99, 33, 17, 255]);
  await page.locator('#scopes').evaluate(element => element.insertAdjacentHTML('beforeend',
    '<p><ins id="semantic-insertion">Success <span data-palette="green">retains its meaning</span></ins> <mark id="semantic-mark">Highlight <span data-palette="violet">retains its surface</span></mark></p>'));
  for (const id of ['semantic-insertion', 'semantic-mark']) {
    const parentColor = await page.locator(`#${id}`).evaluate(element => getComputedStyle(element).color);
    await expect(page.locator(`#${id} > span`)).toHaveCSS('color', parentColor);
    await expect(page.locator(`#${id} > span`)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
});

test('keyboard focus retains local and adjacent-surface contrast at a nested theme boundary @platform', async ({ page }) => {
  await page.goto('/examples/demo.html');
  await page.locator('#scope-nested-link').focus();
  await page.keyboard.press('Tab');
  const input = page.locator('#scope-nested-input');
  await expect(input).toBeFocused();
  const focus = await input.evaluate(element => {
    const style = getComputedStyle(element), scope = element.closest('[data-mode],[data-palette]')!;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    const rgba = (color: string) => {
      context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const luminance = (color: string) => rgba(color).slice(0, 3).map(value => {
      const x = value / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
    }).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i]!, 0);
    const contrast = (a: string, b: string) => (Math.max(luminance(a), luminance(b)) + .05) /
      (Math.min(luminance(a), luminance(b)) + .05);
    const surface = (node: Element | null): string => {
      while (node) {
        const color = getComputedStyle(node).backgroundColor;
        if (rgba(color)[3]! > 0) return color;
        node = node.parentElement;
      }
      return 'white';
    };
    const width = parseFloat(style.outlineWidth), reach = width + Math.max(0, parseFloat(style.outlineOffset));
    const target = element.getBoundingClientRect(), boundary = scope.getBoundingClientRect();
    const crosses = target.left - reach < boundary.left || target.right + reach > boundary.right ||
      target.top - reach < boundary.top || target.bottom + reach > boundary.bottom;
    const lengths = style.boxShadow.match(/-?[\d.]+px/g) ?? [];
    const spread = lengths.length >= 4 ? parseFloat(lengths[3]!) : 0;
    const shadowColor = style.boxShadow.replace(/(?:inset\s+)?(?:-?[\d.]+px\s*){2,4}/, '').trim();
    const backing = style.boxShadow !== 'none' && spread >= reach - .5 && rgba(shadowColor)[3] === 255 &&
      contrast(style.outlineColor, shadowColor) >= 3;
    const clipped: string[] = [];
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const parentStyle = getComputedStyle(parent), box = parent.getBoundingClientRect();
      if ((['hidden', 'clip'].includes(parentStyle.overflowX) && (target.left < box.left || target.right > box.right)) ||
        (['hidden', 'clip'].includes(parentStyle.overflowY) && (target.top < box.top || target.bottom > box.bottom))) clipped.push(parent.id || parent.tagName);
    }
    return { visible: element.matches(':focus-visible'), width, local: contrast(style.outlineColor, surface(element)),
      adjacent: contrast(style.outlineColor, surface(scope.parentElement)), crosses, backing, clipped };
  });
  expect(focus.visible).toBe(true);
  expect(focus.width).toBeGreaterThanOrEqual(1);
  expect(focus.local).toBeGreaterThanOrEqual(3);
  expect(!focus.crosses || focus.adjacent >= 3 || focus.backing).toBe(true);
  expect(focus.clipped).toEqual([]);
});
