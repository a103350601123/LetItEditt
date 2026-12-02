const { test, expect } = require('@playwright/test');

test('temporary ORT upscaler smoke test', async ({ page }) => {
  test.setTimeout(180000);
  page.on('console', (message) => console.log('[console]', message.type(), message.text()));
  page.on('pageerror', (error) => console.log('[pageerror]', error.message));
  page.on('requestfailed', (request) => {
    const failure = request.failure();
    console.log('[requestfailed]', request.url(), failure && failure.errorText);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) console.log('[http ' + response.status() + ']', response.url());
  });

  await page.goto('/tests/tmp-upscaler/');
  await page.waitForFunction(
    () => document.title === 'OK' || document.title === 'FAIL',
    null,
    { timeout: 150000 }
  );
  const body = await page.locator('body').innerText();
  console.log(body);
  expect(await page.title(), body).toBe('OK');
});
