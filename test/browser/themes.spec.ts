import { expect, test } from '@playwright/test';
import { colors, palettes, setTheme, type Mode, type Palette } from '../helpers/colors';

for (const system of ['light', 'dark'] as const) {
  test.describe(`system preference ${system}`, () => {
    test.use({ colorScheme: system });
    for (const method of ['attributes', 'radios'] as const) {
      for (const mode of ['auto', 'light', 'dark'] as Mode[]) {
        for (const palette of Object.keys(palettes) as Palette[]) {
          test(`${method}: ${mode}/${palette}`, {
            tag: mode === 'auto' && palette === 'blue' ? ['@platform'] : [],
          }, async ({ page }) => {
            await page.goto('/examples/demo.html');
            await setTheme(page, mode, palette, method);
            const sample = await colors(page.locator('html'));
            expect(sample.hue).toBe(palettes[palette]);
            expect(sample.dark).toBe((mode === 'auto' ? system : mode) === 'dark');
            for (const [name, ratio] of Object.entries(sample.ratios)) {
              expect(ratio, `${name} contrast against all local surfaces`).toBeGreaterThanOrEqual(
                ['focus', 'border-strong'].includes(name) ? 3 : 4.5);
            }
            expect((await colors(page.locator('button kbd').first())).contrast,
              'keyboard shortcut inside an action remains readable').toBeGreaterThanOrEqual(4.5);
            const controls = await page.locator('#updates').evaluate((checkbox: HTMLInputElement) => {
              const invalid = document.querySelector('#invalid')!;
              const placeholder = document.querySelector('#full-name')!;
              const probe = document.createElement('span');
              document.body.append(probe);
              probe.style.color = 'var(--declass-color-accent)';
              const accent = getComputedStyle(probe).color;
              probe.style.color = 'var(--declass-color-danger)';
              const danger = getComputedStyle(probe).color;
              probe.style.color = 'var(--declass-color-muted)';
              const muted = getComputedStyle(probe).color;
              probe.remove();
              return { accent: getComputedStyle(checkbox).accentColor, expectedAccent: accent,
                invalid: getComputedStyle(invalid).borderColor, danger,
                placeholder: getComputedStyle(placeholder, '::placeholder').color, muted };
            });
            expect(controls.accent).toBe(controls.expectedAccent);
            expect(controls.invalid).toBe(controls.danger);
            expect(controls.placeholder).toBe(controls.muted);
            await expect(page.locator('#updates')).toBeChecked();
            await expect(page.locator('#topic option:checked')).toHaveCount(1);

            await page.locator('#example-dialog').evaluate((dialog: HTMLDialogElement) => dialog.showModal());
            await expect(page.getByRole('dialog')).toBeInViewport({ ratio: 1 });
            const dialog = await colors(page.locator('#example-dialog'));
            expect(dialog.background).toEqual(sample.tokens.surface);
            expect(dialog.contrast).toBeGreaterThanOrEqual(4.5);
            await page.keyboard.press('Escape');
            await page.locator('#example-popover').evaluate((popover: HTMLElement) => popover.showPopover());
            await expect(page.locator('#example-popover')).toBeInViewport({ ratio: 1 });
            const popover = await colors(page.locator('#example-popover'));
            expect(popover.background).toEqual(sample.tokens.surface);
            const centered = await page.locator('#example-popover').evaluate(element => {
              const box = element.getBoundingClientRect();
              return Math.abs(box.top + box.height / 2 - innerHeight / 2);
            });
            expect(centered).toBeLessThan(1);
          });
        }
      }
    }
  });
}

test('preview layer and unlayered consumer styles preserve cascade precedence', async ({ page }) => {
  await page.goto('/examples/demo.html');
  await setTheme(page, 'light', 'violet', 'radios');
  await page.locator('html').evaluate(root => {
    (root as HTMLElement).dataset.mode = 'dark';
    (root as HTMLElement).dataset.palette = 'green';
  });
  const preview = await colors(page.locator('html'));
  expect(preview.dark).toBe(false);
  expect(preview.hue).toBe('300');
  await page.addStyleTag({ content: ':root { --declass-accent-hue: 155; } a { text-decoration-thickness: 3px; }' });
  expect((await colors(page.locator('html'))).hue).toBe('155');
  await expect(page.locator('a[href]').first()).toHaveCSS('text-decoration-thickness', '3px');
});
