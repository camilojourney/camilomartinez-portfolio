import { test, expect } from '@playwright/test';
import block8 from '../fixtures/block-8.json';
import { projectSources } from '../fixtures/project-sources';

// Independent acceptance text: public bullets only, resume.md, Block 8, 2026-11-26.
// Never read the private resume in a test or publish its internal notes.
// Invoz's first two lines follow the owner's site wording of 2026-11-28 (an app for Mac and iPhone), not the CV.
for (const [slug, entry] of Object.entries(block8)) {
  test(`${entry.title}: a CV reader finds the same work and dates`, async ({ page }) => {
    await page.goto(`/projects/${slug}`);
    await expect(page.getByRole('heading', { level: 1, name: entry.title, exact: true })).toBeVisible();
    const metadata = page.locator('[data-project-date]');
    await expect(metadata).toBeVisible();
    expect((await metadata.innerText()).split(' · ')[0]).toBe(entry.dates);
    for (const bullet of entry.bullets) await expect(page.getByText(bullet, { exact: true })).toBeVisible();
    const study = page.getByRole('region', { name: 'Project story' });
    const sources = study.locator('a[href*="github.com"]');
    const expected = projectSources[slug];
    if (expected) {
      await expect(sources).toHaveCount(1);
      await expect(sources).toHaveAttribute('href', expected);
    } else {
      await expect(sources).toHaveCount(0);
    }
  });
}
