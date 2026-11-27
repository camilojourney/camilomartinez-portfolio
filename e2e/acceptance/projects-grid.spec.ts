import { test, expect } from '@playwright/test';
const names=['Invoz','Syncloom','Pilaster','Personal Fitness Analytics System','Job Tracker','Elucy'];
for (const width of [390,1200]) test('the six-project shelf at '+width, async ({page}) => {
  await page.setViewportSize({width,height:900});await page.goto('/projects');
  const shelf=page.getByRole('region',{name:'Project catalogue'});
  await expect(shelf.getByRole('heading',{level:2})).toHaveText(names);
  await expect(shelf.getByRole('link',{name:'Open project'})).toHaveCount(6);
  await expect(shelf.locator('a.repo')).toHaveAttribute('href','https://github.com/camilojourney/syncloom');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
