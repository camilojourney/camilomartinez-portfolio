import { expect, test } from '@playwright/test';

test('editorial and app pages share a readable body and page title', async ({ page }) => {
  for (const width of [390, 1200]) {
    await page.setViewportSize({ width, height: 900 });
    let pageTitleSize: string | undefined;
    for (const path of ['/', '/about', '/projects', '/apps/focus-time']) {
      await page.goto(path);
      await expect(page.locator('body')).toHaveCSS('font-size', '18px');
      const title = page.getByRole('heading', { level: 1 });
      pageTitleSize ??= await title.evaluate(el => getComputedStyle(el).fontSize);
      await expect(title).toHaveCSS('font-size', pageTitleSize);
    }
  }
});
