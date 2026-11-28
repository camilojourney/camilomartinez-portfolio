import { test, expect } from '@playwright/test';
const names=['Invoz','Syncloom','Pilaster','Personal Fitness Analytics System','Job Tracker','Elucy'];
for (const width of [390,1200]) test('the six-project shelf at '+width, async ({page}) => {
  await page.setViewportSize({width,height:900});await page.goto('/projects');
  const shelf=page.getByRole('region',{name:'Project catalogue'});
  await expect(shelf.getByRole('heading',{level:2})).toHaveText(names);
  await expect(shelf.getByRole('link',{name:'Open project'})).toHaveCount(6);
  await expect(shelf.locator('a.repo')).toHaveCount(3);
  for (const [i,r] of ['syncloom','job-tracker','elucy'].entries()) await expect(shelf.locator('a.repo').nth(i)).toHaveAttribute('href','https://github.com/camilojourney/'+r);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
