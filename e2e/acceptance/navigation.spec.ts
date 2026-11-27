import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
  test('AC-017: Projects grid → case study → back', async ({ page }) => {
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');
    // Find the Syncloom case study link
    const studyLink = page.locator('a[href="/projects/syncloom"]').filter({ hasText: 'Case study' }).first();
    await studyLink.click();
    await expect(page).toHaveURL(/\/projects\/syncloom/);
    await page.getByRole('link', { name: /Back to Projects|← Projects|All Projects/i }).click();
    await expect(page).toHaveURL(/\/projects/);
  });
});
