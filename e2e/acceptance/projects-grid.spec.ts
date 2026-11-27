import { test, expect } from '@playwright/test';

test.describe('Projects Grid', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');
  });

  test('AC-001: Invoz card renders', async ({ page }) => {
    await expect(page.getByText('Invoz', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Swift', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Invoz website' })).toHaveAttribute('href', 'https://invoz.io');
  });

  test('AC-002: Syncloom is a review workflow with a public source', async ({ page }) => {
    const card = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Syncloom', exact: true }) });
    await expect(card).toContainText('English or Spanish posts for review.');
    await expect(card.getByRole('link', { name: 'GitHub repository' })).toHaveAttribute('href', 'https://github.com/camilojourney/syncloom');
  });

  test('AC-003: Elucy links to the learning app, not an unconfirmed monitoring deployment', async ({ page }) => {
    const card = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Elucy', exact: true }) });
    await expect(card).toContainText('saves their progress.');
    await expect(card.getByRole('link', { name: 'Elucy website' })).toHaveAttribute('href', 'https://elucy.camilomartinez.co');
    await expect(page.getByRole('link', { name: 'Watch agents live' })).toHaveCount(0);
  });

  test('AC-004: Pilaster card renders', async ({ page }) => {
    await expect(page.getByText('Pilaster', { exact: true })).toBeVisible();
  });

  test('AC-005: Genpeli card renders', async ({ page }) => {
    await expect(page.getByText('Genpeli', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Video editing', { exact: true }).first()).toBeVisible();
  });

  test('AC-006: Job Tracker card renders', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Job Tracker' })).toBeVisible();
  });

  test('AC-007: Holusight card renders', async ({ page }) => {
    await expect(page.getByText('Holusight', { exact: true }).first()).toBeVisible();
  });

  test('AC-008: AI Advisory Board card renders', async ({ page }) => {
    await expect(page.getByText('AI Advisory Board')).toBeVisible();
  });

  test('AC-009: Social Media Pipeline is gone', async ({ page }) => {
    await expect(page.getByText('Social Media Pipeline')).not.toBeVisible();
  });

  test('AC-010: Chatbot reframed as engineering story', async ({ page }) => {
    // Chatbot is tier 3 inside the personal/research section.
    await expect(page.getByText('How I Built This Chatbot')).toBeVisible();
    await expect(page.getByText('LLM evaluation', { exact: true })).toBeVisible();
    await expect(page.getByText('Self-Improving AI Chatbot')).not.toBeVisible();
  });
});

test.describe('Projects Page Mobile', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('AC-027: Projects page on mobile', async ({ page }) => {
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Invoz', { exact: true }).first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
