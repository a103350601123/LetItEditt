import { test, expect } from '@playwright/test';

/* Redesign Batch B e2e — added but NOT executed in the build environment
   (no Chrome); run `npm run test:e2e` before deployment. */

test('case converter live result and copy', async ({ page }) => {
  await page.goto('/media-and-motion/case-converter/');
  const input = page.locator('[data-role="input"]');
  await input.fill('hello world');
  await page.locator('[data-control="mode"]').selectOption('camel');
  await expect(page.locator('[data-role="output"]')).toHaveValue('helloWorld');
});

test('password generator produces requested length', async ({ page }) => {
  await page.goto('/media-and-motion/password-generator/');
  const value = await page.locator('[data-role="output"]').inputValue();
  expect(value.split('\n')[0]).toHaveLength(20);
});

test('developer category lists 25 tools', async ({ page }) => {
  await page.goto('/categories/web-code-editing/');
  await expect(page.locator('.tool-card')).toHaveCount(25);
});

test('text category lists 22 tools', async ({ page }) => {
  await page.goto('/categories/text-writing-editing/');
  await expect(page.locator('.tool-card')).toHaveCount(22);
});

test('regex tester highlights matches', async ({ page }) => {
  await page.goto('/media-and-motion/regex-tester/');
  await expect(page.locator('.dt-preview mark').first()).toBeVisible();
});
