import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

for (const stylesheet of ['/src/semantic.css', '/build/declass.css', '/build/declass.min.css']) {
  test(`only the new namespace customizes framework consumers with ${stylesheet} @platform`, async ({ page }) => {
    const tokens = (await readFile('test/public-tokens.tsv', 'utf8')).split('\n')
      .filter(line => line.startsWith('--declass-')).map(line => line.split('\t')[0]!).sort();
    expect(tokens).toHaveLength(53);
    await page.route('**/examples/demo.html', async route => {
      const response = await route.fetch();
      const original = await response.text();
      expect(original).toContain('href="../src/semantic.css"');
      await route.fulfill({ response, body: original.replace('href="../src/semantic.css"', `href="${stylesheet}"`) });
    });
    await page.goto('/examples/demo.html');
    const names = await page.locator('html').evaluate(root => [...getComputedStyle(root)]
      .filter(name => /^--(?:sf|declass)-/.test(name)).sort());
    expect(names).toEqual(tokens);
    const link = page.locator('#writing a[href]').first();
    const originalColor = await link.evaluate(element => getComputedStyle(element).color);
    expect(originalColor).not.toBe('rgb(17, 33, 99)');

    // The new token keeps its stylesheet default; only the old name is overridden.
    await page.locator('html').evaluate(root => root.style.setProperty('--sf-color-accent', 'rgb(17, 33, 99)'));
    await expect(link).toHaveCSS('color', originalColor);
    await page.locator('html').evaluate(root => root.style.setProperty('--declass-color-accent', 'rgb(17, 33, 99)'));
    await expect(link).toHaveCSS('color', 'rgb(17, 33, 99)');
    await page.locator('html').evaluate(root => root.style.removeProperty('--declass-color-accent'));
    await expect(link).toHaveCSS('color', originalColor);
  });
}
