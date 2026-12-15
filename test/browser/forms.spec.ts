import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/examples/demo.html');
  await page.locator('details').filter({ has: page.locator('#interests') }).locator('summary').click();
});

test('native controls preserve values, rich labels and reported states @platform', async ({ page }) => {
  await page.getByLabel('Name (required)', { exact: true }).fill('Alex Morgan');
  await page.locator('#email').fill('alex@example.com');
  await page.locator('#topic').selectOption({ index: 1 });
  await expect(page.locator('#topic option:checked')).toHaveCount(1);
  await page.locator('#interests').selectOption([{ index: 0 }, { index: 2 }]);
  await expect(page.locator('#interests option:checked')).toHaveCount(2);
  await page.locator('#message').fill('A native textarea keeps user input.');
  await expect(page.locator('#message')).toHaveValue('A native textarea keeps user input.');
  await page.locator('#updates').uncheck();
  await expect(page.locator('#updates')).not.toBeChecked();
  await page.locator('label[for="updates"]').click({ position: { x: 5, y: 5 } });
  await expect(page.locator('#updates')).toBeChecked();
  await expect(page.locator('label[for="updates"]')).toHaveCSS('display', 'block');
  await expect(page.locator('label[for="updates"] strong')).toHaveCSS('display', 'inline');
  await expect(page.locator('label[for="updates"] a')).toHaveCSS('display', 'inline');
  await expect(page.locator('#disabled')).toBeDisabled();
  await expect(page.locator('#unavailable')).toBeDisabled();
  await expect(page.locator('#readonly')).toHaveAttribute('readonly', '');
  await expect(page.locator('#readonly')).toHaveCSS('border-top-style', 'dashed');
  const opacity = await page.locator('#disabled').evaluate(element => Number(getComputedStyle(element).opacity));
  expect(opacity).toBeGreaterThan(0);
  expect(opacity).toBeLessThan(1);
  await expect(page.locator('#invalid')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#suggested-topic')).toHaveAttribute('list', 'topic-suggestions');
  await expect(page.locator('#attachment')).toHaveAttribute('type', 'file');
  await expect(page.locator('#range')).toHaveAttribute('type', 'range');
});

test('native validation distinguishes untouched, submitted and reported errors', async ({ page }) => {
  const field = page.locator('#email');
  await expect(field).toHaveValue('');
  expect(await field.evaluate((element: HTMLInputElement) => element.validity.valueMissing)).toBe(true);
  expect(await field.evaluate(element => element.matches(':user-invalid'))).toBe(false);
  await field.fill('incomplete@');
  await field.press('Tab');
  expect(await field.evaluate((element: HTMLInputElement) => element.validity.typeMismatch)).toBe(true);
  await field.fill('reader@example.com');
  expect(await field.evaluate((element: HTMLInputElement) => element.checkValidity())).toBe(true);
  await expect(page.locator('#invalid-help')).toBeVisible();
});
