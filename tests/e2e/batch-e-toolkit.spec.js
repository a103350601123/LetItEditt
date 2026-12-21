import { test, expect } from '@playwright/test';
// Batch E smoke specs. Not executed in this environment (no Chrome).
const slugs = ['redact-text-online','har-viewer','large-csv-viewer-editor','string-art-generator','paint-by-numbers-generator','video-background-remover','bold-text-generator','infinite-craft','internet-provider-detector','dictation-online'];
for (const slug of slugs) {
  test(slug + ' workspace loads', async ({ page }) => {
    await page.goto('/media-and-motion/' + slug + '/');
    await expect(page.locator('#batche-tool-app')).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
  });
}
