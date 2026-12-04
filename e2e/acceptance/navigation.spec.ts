import { test, expect } from '@playwright/test';
test('a reader can follow a stage to the project and return to the shelf',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:/Can.t trust it/}).click();
  await page.locator('.stage-cards a[href="/projects/syncloom"]').click();
  await expect(page).toHaveURL(/\/projects\/syncloom$/);
  await page.getByRole('link',{name:'← Selected projects'}).click();
  await expect(page.getByRole('region',{name:'Project catalogue'})).toBeVisible();
});
