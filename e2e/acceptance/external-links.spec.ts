import { test, expect } from '@playwright/test';

test.describe('External Links', () => {
  test('AC-019: the retired observatory deployment is not offered', async ({ request }) => {
    const response = await request.get('/projects');
    expect(response.status()).toBe(200);
    expect(await response.text()).not.toContain('holus-observatory.vercel.app');
  });

  test('AC-020: Invoz link works', async ({ request }) => {
    const response = await request.get('https://invoz.io');
    expect(response.status()).toBeLessThan(400);
  });

  test('AC-021: Pilaster link works', async ({ request }) => {
    const response = await request.get('https://pilaster.ai');
    expect(response.status()).toBeLessThan(400);
  });

  test('AC-022: Genpeli link works', async ({ request }) => {
    const response = await request.get('https://editai.ai');
    expect(response.status()).toBeLessThan(400);
  });

  test('AC-023: Holusight 404 is not linked from the portfolio', async ({ page }) => {
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('a[href*="holusight.com"]')).toHaveCount(0);
  });

  test('AC-024: AI Advisor Board link works', async ({ request }) => {
    const response = await request.get('https://ai-advisor-board.vercel.app');
    expect(response.status()).toBe(200);
  });

  test('AC-025: Job Tracker links to its repository, not a stale demo', async ({ request }) => {
    const response = await request.get('/projects/job-tracker');
    expect(response.status()).toBe(200);
    const html = await response.text();
    // The owner named the repository public on 2026-11-28.
    expect(html).toContain('https://github.com/camilojourney/job-tracker');
    expect(html).not.toContain('job-tracker-swart-eta.vercel.app');
  });
});
