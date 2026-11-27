import { test, expect } from '@playwright/test';

test.describe('Case Study Pages', () => {
  test('AC-011: Syncloom separates current review rules from its first version', async ({ page }) => {
    await page.goto('/projects/syncloom');
    await expect(page.getByRole('heading', { level: 1, name: 'Syncloom' })).toBeVisible();
    await expect(page.getByText(/the exact version is approved/)).toBeVisible();
    await expect(page.getByText(/in the first version/)).toBeVisible();
  });

  test('AC-012: Elucy labels the gap-mapping layer as design', async ({ page }) => {
    await page.goto('/projects/elucy');
    await expect(page.getByRole('heading', { name: 'Elucy', level: 1 })).toBeVisible();
    await expect(page.getByText(/Designing a layer that maps a person's projects/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'GitHub repository' })).toHaveCount(0);
  });

  test('AC-013: Genpeli case study loads', async ({ page }) => {
    await page.goto('/projects/genpeli');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /Genpeli/ })).toBeVisible();
    await expect(page.getByText(/transcribes speech, cuts clips and adds word-level captions/) ).toBeVisible();
  });

  test('AC-014: Invoz case study loads', async ({ page }) => {
    await page.goto('/projects/invoz-ai');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /Invoz/ })).toBeVisible();
  });

  test('AC-015: Holusight case study loads', async ({ page }) => {
    await page.goto('/projects/holusight');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /Holusight/ })).toBeVisible();
    await expect(page.locator('a[href*="holusight.com"]')).toHaveCount(0);
  });

  test('AC-016: Social Media Pipeline case study loads', async ({ page }) => {
    const response = await page.goto('/projects/social-media-pipeline');
    expect(response?.status()).toBeLessThan(400);
    await expect(page.getByRole('heading', { name: 'Social Media Pipeline' })).toBeVisible();
    const technicalStory = page.getByRole('link', { name: 'Read the source', exact: true });
    await expect(technicalStory).toHaveAttribute('target', '_blank');
    await expect(technicalStory).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(page.getByRole('region', { name: 'Built with', exact: true })).toBeVisible();
  });
});
