import { expect,test } from '@playwright/test';
for(const width of [1200,390])test('stage path, selection and idle recovery at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  const home=page.getByRole('region',{name:'Stage path'});await expect(home.getByRole('heading',{name:'Where is your AI stuck?'})).toBeVisible();
  const buttons=home.locator('ol button');await expect(buttons).toHaveCount(5);
  for(const [i,names] of [['Invoz'],['Personal Fitness Analytics System'],['Job Tracker'],['Syncloom','Pilaster'],['Elucy']].entries()){
    const button=buttons.nth(i);if(await button.getAttribute('aria-pressed')!=='true')await button.click();
    await expect(home.locator('.stage-cards strong')).toHaveText(names);await expect(button).toHaveAttribute('aria-pressed','true');
  }
  await buttons.last().click();await expect(home.getByText('Pick a stuck point for a practical next step.')).toBeVisible();
  const wave=home.locator('path.signal');await expect(wave).toHaveAttribute('d',/^M/);
  const first=await wave.getAttribute('d');await page.waitForTimeout(120);expect(await wave.getAttribute('d')).toBe(first);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
