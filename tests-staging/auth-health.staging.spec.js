const {test, expect} = require('@playwright/test');

const STAGING_PROJECT_REF = 'wsgfpvajgxjypvmifukv';

test('local staging frontend is paired with healthy staging availability and email auth', async ({page}) => {
  await page.goto('/book.html');

  const environment = await page.evaluate(() => ({
    environment: window.MamaAuth.environment,
    url: window.MAMA_AUTH_CONFIG.url,
  }));
  expect(environment.environment).toBe('staging');
  expect(environment.url).toBe(`https://${STAGING_PROJECT_REF}.supabase.co`);

  await expect(page.locator('#bookingStatus')).toContainText('Live availability is ready');
  await expect(page.getByRole('button', {name: /Tuesday/})).toBeEnabled();
  await expect(page.getByRole('button', {name: /Thursday/})).toBeEnabled();

  const authSettings = await page.evaluate(async () => {
    const config = window.MAMA_AUTH_CONFIG;
    const response = await fetch(`${config.url}/auth/v1/settings`, {
      headers: {apikey: config.publishableKey},
    });
    return {status: response.status, body: await response.json()};
  });

  expect(authSettings.status).toBe(200);
  expect(authSettings.body.external.email).toBe(true);
  expect(authSettings.body.disable_signup).toBe(false);
});
