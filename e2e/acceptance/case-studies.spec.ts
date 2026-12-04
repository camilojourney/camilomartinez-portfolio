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
    await expect(page.getByText('Whisper transcribes the speech. The editing pipeline uses FFmpeg to cut shorter clips and adds captions timed to individual words.', { exact: true })).toBeVisible();
  });

  test('AC-014: Invoz case study loads', async ({ page }) => {
    await page.goto('/projects/invoz-ai');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /Invoz/ })).toBeVisible();
  });

  test('AC-015: the two unsupported presentations are omitted', async ({ request }) => {
    for (const old of ['ai-coaching-app', 'holusight']) {
      expect((await request.get('/projects/' + old)).status()).toBe(404);
    }
  });

  test('AC-016: the deleted project write-ups are gone', async ({ request }) => {
    for (const deleted of ['social-media-pipeline', 'trading-bot', 'ai-content-creator', 'rag-system']) {
      expect((await request.get('/projects/' + deleted)).status()).toBe(404);
    }
  });
});
