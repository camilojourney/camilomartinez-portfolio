import { test, expect } from '@playwright/test';

// Pages the owner approved on the design board, with the wording he approved.

for (const width of [390, 1200]) {
  test(`the not found page reports a failed evaluation, centered, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto('/this-page-does-not-exist');
    expect(response!.status()).toBe(404);
    const title = page.getByRole('heading', { level: 1, name: 'This page failed its evaluation' });
    await expect(title).toBeVisible();
    await expect(page.locator('main')).toContainText('I test AI systems for a living, so I ran the check on this address too.');
    const report = page.getByRole('group', { name: 'Evaluation report' });
    for (const [term, value] of [
      ['Test', 'Does this page exist?'],
      ['Expected', 'A page'],
      ['Got', 'Nothing'],
      ['Verdict', 'FAIL · confidence 100%'],
      ['Reviewer', 'Checked by a human. Still not here.'],
    ]) {
      await expect(report.locator('div').filter({ has: page.getByText(term!, { exact: true }) })).toContainText(value!);
    }
    await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
    await expect(page.getByRole('link', { name: 'See my work' })).toHaveAttribute('href', '/projects');
    // Centered: the title, the report and the buttons sit on the middle of the page.
    for (const part of [title, report, page.getByRole('link', { name: 'Back to home' }).locator('..')]) {
      const box = await part.evaluate((el) => el.getBoundingClientRect().toJSON());
      expect(Math.abs(box.left + box.width / 2 - width / 2)).toBeLessThanOrEqual(2);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('the not found page runs its test again, and stops after three failed runs', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');
  const again = page.getByRole('button', { name: 'Run the test again' });
  const report = page.getByRole('group', { name: 'Evaluation report' });
  await again.click();
  await expect(report).toContainText('Run 2. Checked again. Still not here.');
  await again.click();
  await expect(report).toContainText('Run 3. Still not here. Stopping after three failed runs.');
  await expect(page.getByRole('button', { name: 'Paused after three failed runs' })).toBeDisabled();
});

test('the sign-in page says it is for the owner only', async ({ page }) => {
  await page.goto('/signin');
  await expect(page.getByRole('heading', { level: 1, name: 'Owner sign-in' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Owner only');
  await expect(page.locator('main')).toContainText(
    'This connects my own WHOOP account so the dashboards stay up to date. It does not accept any other account.',
  );
  await expect(page.getByRole('button', { name: 'Sign in with WHOOP' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('Connect your WHOOP account');
});

test('a refused sign-in is told the sign-in is for the site owner', async ({ page }) => {
  await page.goto('/auth/error?error=AccessDenied');
  await expect(page.getByRole('heading', { level: 1, name: 'This sign-in is for the site owner' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Sign-in stopped');
  await expect(page.locator('main')).toContainText("Only Camilo's own account can connect here. Nothing from your account was saved.");
  await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
  await expect(page.getByRole('link', { name: 'See my work' })).toHaveAttribute('href', '/projects');
});

test('a sign-in that failed at WHOOP says to try again', async ({ page }) => {
  await page.goto('/auth/error?error=OAuthCallbackError');
  await expect(page.getByRole('heading', { level: 1, name: 'Could not connect to WHOOP' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Please try again in a few minutes.');
  await expect(page.locator('main')).not.toContainText('This sign-in is for the site owner');
});

test('the privacy policy describes what the site does today', async ({ page }) => {
  await page.goto('/privacy-policy');
  const main = page.locator('main');
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();
  await expect(main).toContainText('Last updated: 30 November 2026');
  await expect(main.getByRole('heading', { level: 2 })).toHaveText([
    '1. The short version',
    '2. What the site collects when you visit',
    '3. The chat',
    '4. Email',
    '5. The health and training data here is mine',
    '6. Focus Time',
    '7. Companies involved',
    '8. Links to other sites',
    '9. Your choices',
    '10. Children',
    '11. Changes and contact',
  ]);
  await expect(main).toContainText('Vercel Web Analytics and Speed Insights count page views and measure loading speed.');
  await expect(main).toContainText('Only my own accounts can be connected to this site.');
  await expect(main).toContainText('juancamilomabe@gmail.com');
  for (const gone of ['newsletter', 'advertising', 'payments', 'message boards']) await expect(main).not.toContainText(gone);
});

test('the terms describe the site as a personal portfolio', async ({ page }) => {
  await page.goto('/terms-of-service');
  const main = page.locator('main');
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of Service' })).toBeVisible();
  await expect(main).toContainText('Last updated: 30 November 2026');
  await expect(main.getByRole('heading', { level: 2 })).toHaveText([
    '1. What this site is',
    '2. The work shown here',
    '3. Demos, dashboards and the chat',
    '4. Fair use',
    '5. Downloads',
    '6. Links to other sites',
    '7. No warranty',
    '8. Changes and law',
    '9. Contact',
  ]);
  await expect(main).toContainText('These terms are governed by the laws of the State of New York, United States.');
  await expect(main).toContainText('They are not medical or training advice.');
  await expect(main).toContainText('juancamilomabe@gmail.com');
  await expect(main).not.toContainText('User Data Rights');
});
