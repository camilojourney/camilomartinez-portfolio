import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { projectSources } from '../fixtures/project-sources';

for (const [slug, source] of Object.entries(projectSources)) {
  test(`${slug}: the card opens a case study, decodes its local image and respects source visibility`, async ({ page }) => {
    await page.goto('/projects');
    const card = page.locator('article').filter({ has: page.locator(`h3 a[href="/projects/${slug}"]`) });
    await expect(card).toHaveCount(1);
    const image = card.locator('img');
    await image.scrollIntoViewIfNeeded();
    const file = await image.evaluate(async node => {
      await node.decode();
      if (!node.naturalWidth) throw new Error('Image did not load');
      const url = new URL(node.currentSrc);
      return url.searchParams.get('url') || url.pathname;
    });
    expect(file).toMatch(/^\/images\//);
    expect(existsSync(resolve('public', '.' + file))).toBe(true);
    const repos = card.locator('a[href*="github.com"]');
    if (source) await expect(repos).toHaveAttribute('href', source);
    else await expect(repos).toHaveCount(0);
    await card.getByRole('link', { name: 'Case study', exact: true }).click();
    const links = page.getByRole('region', { name: 'Project story' }).locator('a[href*="github.com"]');
    if (source) await expect(links).toHaveAttribute('href', source);
    else await expect(links).toHaveCount(0);
  });
}
