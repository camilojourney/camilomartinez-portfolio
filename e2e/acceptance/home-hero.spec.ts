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

const vectors = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Stage path' }).locator('.b-node [data-vec]');
const directions = (page: import('@playwright/test').Page) =>
  vectors(page).evaluateAll((els) => els.map((el) => el.getAttribute('d')));

test('the five spheres are entangled: each points its own way and steering one moves them all', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(vectors(page)).toHaveCount(5);
  const still = await directions(page);
  expect(new Set(still).size).toBe(5);
  // Reduced motion: nothing drifts on its own.
  await page.waitForTimeout(200);
  expect(await directions(page)).toEqual(still);
  const box = (await page.locator('.b-node').nth(1).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2 + 20);
  await expect.poll(async () => (await directions(page)).filter((d, i) => d !== still[i]).length).toBe(5);
  expect(new Set(await directions(page)).size).toBe(5);
});

test('the spheres turn on their own when motion is allowed', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(vectors(page)).toHaveCount(5);
  const before = await directions(page);
  await expect.poll(async () => (await directions(page)).filter((d, i) => d !== before[i]).length).toBe(5);
});

test('the opening line reads in one typeface, with no slanted phrases', async ({ page }) => {
  await page.goto('/');
  const lede = page.getByRole('region', { name: 'Stage path' }).locator('.lede');
  await expect(lede).toHaveText(
    'AI evaluation and implementation analyst who designs tests for AI workflows, measures their quality, and puts human review in the loop.',
  );
  await expect(lede.locator('em')).toHaveCount(0);
});

/**
 * Height of the drawn wave. Untouched it is at most twice the picked amplitude (10.5px), since the
 * first stuck point starts picked. A bend toward the mouse makes it much taller.
 */
const UNTOUCHED_AT_MOST = 22;
const waveHeight = (page: import('@playwright/test').Page) =>
  page
    .getByRole('region', { name: 'Stage path' })
    .locator('path.signal')
    .evaluate((el) => (el as SVGPathElement).getBBox().height);

/** A point on the wave halfway between the second and third spheres. */
async function betweenSpheres(page: import('@playwright/test').Page) {
  const nodes = page.locator('.b-node');
  const a = (await nodes.nth(1).boundingBox())!;
  const b = (await nodes.nth(2).boundingBox())!;
  return { x: (a.x + a.width + b.x) / 2, y: a.y + a.height / 2 };
}

test('the wave bends toward the mouse and lets go when the mouse is out of reach', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(vectors(page)).toHaveCount(5);
  const on = await betweenSpheres(page);
  expect(await waveHeight(page)).toBeLessThan(UNTOUCHED_AT_MOST);
  await page.mouse.move(on.x, on.y + 28);
  await expect.poll(() => waveHeight(page)).toBeGreaterThan(40);
  await page.mouse.move(on.x, on.y + 400);
  await expect.poll(() => waveHeight(page)).toBeLessThan(UNTOUCHED_AT_MOST);
});

test('under reduced motion the wave does not bend to the mouse', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(vectors(page)).toHaveCount(5);
  const on = await betweenSpheres(page);
  await page.mouse.move(on.x, on.y + 28);
  await page.waitForTimeout(300);
  // Hovering a stuck point still swells its two segments; that is all that changes.
  expect(await waveHeight(page)).toBeLessThan(UNTOUCHED_AT_MOST);
});

test('under reduced motion a pick redraws the wave at once, with the text, not a frame later', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(vectors(page)).toHaveCount(5);
  const drawn = await page.evaluate(async () => {
    const wave = document.querySelector('.board-home path.signal')!;
    const before = wave.getAttribute('d');
    document.querySelectorAll<HTMLButtonElement>('.board-path button')[3]!.click();
    // React applies the pick in a microtask, before any frame is drawn.
    await Promise.resolve();
    const atOnce = wave.getAttribute('d');
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return { before, atOnce, later: wave.getAttribute('d') };
  });
  expect(drawn.atOnce).not.toBe(drawn.before);
  expect(drawn.later).toBe(drawn.atOnce);
});

test('where the path runs down the page the wave keeps to its lane, clear of the text beside it', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(vectors(page)).toHaveCount(5);
  const nodes = page.locator('.b-node');
  const a = (await nodes.nth(1).boundingBox())!;
  const b = (await nodes.nth(2).boundingBox())!;
  await page.mouse.move(a.x + a.width / 2 + 24, (a.y + a.height + b.y) / 2);
  await page.waitForTimeout(600);
  const wave = page.getByRole('region', { name: 'Stage path' }).locator('path.signal');
  const width = await wave.evaluate((el) => (el as SVGPathElement).getBBox().width);
  expect(width).toBeLessThan(UNTOUCHED_AT_MOST);
});
