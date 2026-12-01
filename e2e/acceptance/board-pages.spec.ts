import { test, expect, type Page } from '@playwright/test';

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

const astoriaMap = (page: Page) => page.getByRole('img', { name: /^Map of Astoria/ });
const astoriaRuns = (page: Page) => page.getByRole('group', { name: 'The eight runs' }).getByRole('button');
const runCards = (page: Page) => page.getByRole('heading', { level: 3, name: /^Run #\d+$/ });

for (const width of [390, 1200]) {
  test(`Astoria reads as a finished experiment with its final numbers, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const asked: string[] = [];
    page.on('request', (request) => asked.push(request.url()));
    await page.goto('/apps/astoria-conquest');
    const main = page.locator('main');
    await expect(main).toContainText('Finished experiment · Sep to Dec 2025');
    await expect(page.getByRole('heading', { level: 1, name: 'Astoria Conquest' })).toBeVisible();
    await expect(main).toContainText(
      'Can my run tracks show which streets of a neighborhood I have covered? I tested it on Astoria, Queens: eight runs, matched street by street against the map.',
    );
    for (const [term, value, note] of [
      ['Street covered', '24.25 mi', 'of 172.05 miles in Astoria'],
      ['Share of the neighborhood', '14.09%', '686 of 2,104 street segments'],
      ['Runs', '8', '21 Sep to 14 Dec 2025'],
      ['Distance run', '53.2 mi', '10.1 hours on foot'],
    ]) {
      const fact = page.locator('dl > div').filter({ has: page.getByText(term!, { exact: true }) });
      await expect(fact).toContainText(value!);
      await expect(fact).toContainText(note!);
    }
    // Nothing counts up or promises more, and the score that was empty in the data is gone.
    for (const gone of ['Live, updated weekly', 'Last updated', 'Suffer', 'Follow my journey']) await expect(main).not.toContainText(gone);

    // The map is drawn from the site's own street file: no map service, no tiles, nothing to load.
    await expect(astoriaMap(page)).toBeVisible();
    await expect(main).toContainText('Every street in Astoria in grey. The streets I ran in blue. This is the final map.');
    await expect(page.locator('.leaflet-container')).toHaveCount(0);
    await expect(astoriaRuns(page)).toHaveCount(8);
    await expect(astoriaRuns(page).first()).toContainText('Run 1');
    await expect(astoriaRuns(page).first()).toContainText('21 Sep · 8 mi · 87 min');

    // Every graph the page had is still here.
    await expect(page.getByRole('heading', { level: 2 })).toHaveText([
      'The eight runs',
      'The training data',
      'What the experiment showed',
      'How it was built',
    ]);
    for (const graph of ['Weekly Miles Progress', 'Pace History', 'Heart Rate Zones Distribution']) {
      await expect(page.getByRole('heading', { name: graph, exact: true })).toBeVisible();
    }
    await expect(page.locator('.recharts-line')).toHaveCount(2);
    await expect(runCards(page)).toHaveCount(8);

    await expect(page.getByRole('list', { name: 'What the experiment showed' }).getByRole('listitem')).toHaveText([
      /^The matching works\s*Eight GPS tracks from Strava were enough to mark 686 single street segments as covered\.$/,
      /^Coverage costs more than distance\s*I ran 53\.2 miles to cover 24\.25 miles of street\. Reaching new streets means running old ones again, so the route plan matters more than the mileage\.$/,
      /^Effort comes along for free\s*Each run carries its heart rate and WHOOP strain, so the same pipeline shows how hard a route was, not only where it went\.$/,
    ]);
    await expect(page.getByRole('list', { name: 'How it was built' }).getByRole('listitem')).toHaveText([
      /^01\s*Download every street in Astoria from OpenStreetMap\.$/,
      /^02\s*Pull each run's GPS track from Strava\.$/,
      /^03\s*Match the track to street segments and mark them covered\.$/,
      /^04\s*Add up the miles and draw the map\.$/,
    ]);
    await expect(main).toContainText('This experiment is complete. The map and the numbers are final.');
    await expect(page.getByRole('link', { name: 'Read how I built this' })).toHaveAttribute('href', '/projects/astoria-conquest');

    await page.waitForLoadState('networkidle');
    expect(asked.filter((url) => /cartocdn|unpkg|\/api\/astoria/.test(url))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('pressing a run lights up its route on the Astoria map, and pressing it again shows all eight', async ({ page }) => {
  await page.goto('/apps/astoria-conquest');
  const route = astoriaMap(page).locator('[data-layer="route"]');
  const total = page.getByRole('heading', { name: 'Total Runs', exact: true }).locator('..');
  await expect(route).toHaveCount(0);
  await expect(total).toContainText('8');

  const third = astoriaRuns(page).nth(2);
  await third.click();
  await expect(third).toHaveAttribute('aria-pressed', 'true');
  await expect(route).toHaveCount(1);
  await expect(runCards(page)).toHaveText(['Run #3']);
  await expect(total).toContainText('1');

  // The card of a run presses the same way as its small map.
  await page.getByRole('button', { name: /^Run #3/ }).click();
  await expect(third).toHaveAttribute('aria-pressed', 'false');
  await expect(route).toHaveCount(0);
  await expect(runCards(page)).toHaveCount(8);

  await page.getByRole('button', { name: /^Run #8/ }).press('Enter');
  await expect(astoriaRuns(page).nth(7)).toHaveAttribute('aria-pressed', 'true');
  await expect(runCards(page)).toHaveText(['Run #8']);
});

test.describe('read from another time zone', () => {
  test.use({ timezoneId: 'Asia/Tokyo' });

  test('the Astoria runs keep their New York times', async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    page.on('pageerror', (error) => problems.push(error.message));
    await page.goto('/apps/astoria-conquest');
    await expect(runCards(page)).toHaveCount(8);
    await expect(page.locator('main')).toContainText('Sep 21, 2025 at 11:29 AM');
    await page.waitForLoadState('networkidle');
    expect(problems.filter((text) => /hydrat/i.test(text))).toEqual([]);
  });
});
