import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import pictures from '../fixtures/board-images.json';
import { projectSources } from '../fixtures/project-sources';
for (const [slug,picture] of Object.entries(pictures)) {
  test(slug + ': the selected artwork and source policy survive the project click', async ({ page }) => {
    await page.goto('/projects');
    const destination = 'destination' in picture ? picture.destination : '/projects/' + slug;
    const card = page.locator('.board-shelf article').filter({ has: page.locator('a[href="'+destination+'"]') });
    const detail = page.getByRole('region', {name:'Project story'});
    for (const container of [card,detail]) {
      await expect(container).toBeVisible();
      const image=container.getByRole('img',{name:picture.alt,exact:true});
      await image.scrollIntoViewIfNeeded();
      const loaded=await image.evaluate(async node=>{const img=node as HTMLImageElement; await img.decode(); return {path:new URL(img.currentSrc).pathname,width:img.naturalWidth};});
      expect(loaded.path).toBe(picture.file); expect(loaded.width).toBeGreaterThan(0);
      if ('objectPosition' in picture) {
        expect(await image.evaluate(node => getComputedStyle(node).objectPosition)).toBe(picture.objectPosition);
      }
      expect(createHash('sha256').update(readFileSync(resolve('public','.'+loaded.path))).digest('hex')).toBe(picture.webSHA256);
      const repositories=container.locator('a.repo');const source=projectSources[slug];
      if(source)await expect(repositories).toHaveAttribute('href',source);else await expect(container.locator('a[href*="github.com"]')).toHaveCount(0);
      if(container===card) {
        await card.getByRole('link',{name:'Open project'}).click();
        await expect(page).toHaveURL(new RegExp(destination + '$'));
        // Accountability Partner opens the habits app directly, without a story page.
        if ('destination' in picture) {
          await expect(page.getByRole('heading', { level: 1, name: 'Accountability Partner', exact: true })).toBeVisible();
          break;
        }
      }
    }
  });
}
