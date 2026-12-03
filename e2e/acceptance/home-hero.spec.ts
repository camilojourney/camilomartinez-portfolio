import { expect,test } from '@playwright/test';
for(const width of [1200,390])test('stage path, selection and idle recovery at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  const home=page.getByRole('region',{name:'Stage path'});await expect(home.getByRole('heading',{name:'Where is your AI stuck?'})).toBeVisible();
  const buttons=home.locator('ol button');await expect(buttons).toHaveCount(5);
  for(const [i,names] of [['Invoz'],['Personal Fitness Analytics System'],['Job Tracker'],['Syncloom','Pilaster'],['Elucy']].entries()){
    const button=buttons.nth(i);if(await button.getAttribute('aria-pressed')!=='true')await button.click();
    await expect(home.locator('.stage-cards strong')).toHaveText(names);await expect(button).toHaveAttribute('aria-pressed','true');
    for (const card of await home.locator('.stage-cards li').all()) {
      const image = card.getByRole('img');
      const originalRatio = await image.evaluate(async (el: HTMLImageElement) => {
        await el.decode();
        return el.naturalWidth / el.naturalHeight;
      });
      const picture = (await image.boundingBox())!;
      const title = (await card.locator('strong').boundingBox())!;
      expect(picture.width).toBeGreaterThan(300);
      expect(picture.y + picture.height).toBeLessThanOrEqual(title.y);
      expect(picture.width / picture.height).toBeCloseTo(originalRatio, 1);
    }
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

/** The centre of a sphere and where its arrow tip is drawn, both in page pixels. */
async function arrow(page: import('@playwright/test').Page, index: number) {
  const node = page.locator('.b-node').nth(index);
  const box = (await node.boundingBox())!;
  const tip = (await node.locator('[data-tip]').boundingBox())!;
  return { cx: box.x + box.width / 2, cy: box.y + box.height / 2, tx: tip.x + tip.width / 2, ty: tip.y + tip.height / 2 };
}

/** How far, in radians, a sphere's arrow is from pointing at a mouse (dx, dy) pixels from its centre. */
async function offTarget(page: import('@playwright/test').Page, index: number, dx: number, dy: number) {
  const a = await arrow(page, index);
  const off = Math.atan2(a.ty - a.cy, a.tx - a.cx) - Math.atan2(dy, dx);
  return Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
}

test('the sphere closest to the mouse follows it, and a mouse far from all of them steers none', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  // Reduced motion: an arrow jumps to where it is going, so there is no easing to wait out.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(vectors(page)).toHaveCount(5);
  const { cx, cy } = await arrow(page, 2);
  // Outside the sphere, on every side: the whole arrow points straight at the mouse.
  for (const [dx, dy] of [[90, -50], [-70, 60], [0, 120]] as const) {
    await page.mouse.move(cx + dx, cy + dy);
    await expect.poll(() => offTarget(page, 2, dx, dy)).toBeLessThan(0.03);
  }
  // An arrow lying flat ends on the sphere's outline, so its tip dot must be allowed past the drawing's edge.
  expect(await page.locator('.b-node svg').nth(2).evaluate((el) => getComputedStyle(el).overflow)).toBe('visible');
  // Inside the sphere: the tip sits under the mouse.
  await page.mouse.move(cx + 12, cy - 9);
  await expect
    .poll(async () => {
      const a = await arrow(page, 2);
      return Math.hypot(a.tx - (cx + 12), a.ty - (cy - 9));
    })
    .toBeLessThan(1);
  // Nearer the second sphere, that one follows instead.
  const second = await arrow(page, 1);
  await page.mouse.move(second.cx + 60, second.cy - 60);
  await expect.poll(() => offTarget(page, 1, 60, -60)).toBeLessThan(0.03);
  // Further than six sphere radii (216px) from every sphere, the mouse steers nothing.
  await page.mouse.move(cx, cy + 230);
  const left = await directions(page);
  await page.mouse.move(cx - 300, cy + 260);
  await page.waitForTimeout(200);
  expect(await directions(page)).toEqual(left);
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
 * Height of the drawn wave. Untouched it is at most twice the picked amplitude (10px), since the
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

/** The wave's left and right edges on the page, and where the stage text beside it starts. */
const lane = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const wave = document.querySelector('.board-home path.signal')!.getBoundingClientRect();
    const text = document.querySelector('.board-path .b-label')!.getBoundingClientRect();
    return { left: wave.left, right: wave.right, width: wave.width, text: text.left };
  });

for (const width of [820, 390]) {
  test('where the path runs down the page the wave bends to the mouse and stays clear of the text beside it, at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(vectors(page)).toHaveCount(5);
    const nodes = page.locator('.b-node');
    await nodes.nth(2).scrollIntoViewIfNeeded();
    const a = (await nodes.nth(1).boundingBox())!;
    const b = (await nodes.nth(2).boundingBox())!;
    expect((await lane(page)).width).toBeLessThan(UNTOUCHED_AT_MOST);
    let widest = 0;
    // The mouse crosses the row from the screen edge to well inside the text.
    for (const x of [2, a.x + a.width / 2 + 24, a.x + a.width + 40, a.x + a.width + 160]) {
      await page.mouse.move(x, (a.y + a.height + b.y) / 2, { steps: 4 });
      for (let i = 0; i < 6; i += 1) {
        await page.waitForTimeout(100);
        const now = await lane(page);
        widest = Math.max(widest, now.width);
        expect(now.right).toBeLessThanOrEqual(now.text - 4);
        expect(now.left).toBeGreaterThanOrEqual(0);
      }
    }
    expect(widest).toBeGreaterThan(UNTOUCHED_AT_MOST + 8);
  });
}

test.describe('on a phone', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('a finger beside the path bends the wave, and it lets go after the finger lifts', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(vectors(page)).toHaveCount(5);
    const nodes = page.locator('.b-node');
    await nodes.nth(2).scrollIntoViewIfNeeded();
    const a = (await nodes.nth(1).boundingBox())!;
    const b = (await nodes.nth(2).boundingBox())!;
    expect((await lane(page)).width).toBeLessThan(UNTOUCHED_AT_MOST);
    await page.touchscreen.tap(a.x + a.width / 2 + 30, (a.y + a.height + b.y) / 2);
    await expect.poll(async () => (await lane(page)).width).toBeGreaterThan(UNTOUCHED_AT_MOST + 8);
    await expect.poll(async () => (await lane(page)).width, { timeout: 6000 }).toBeLessThan(UNTOUCHED_AT_MOST);
  });

  test('under reduced motion a finger does not bend the wave', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(vectors(page)).toHaveCount(5);
    const nodes = page.locator('.b-node');
    await nodes.nth(2).scrollIntoViewIfNeeded();
    const a = (await nodes.nth(1).boundingBox())!;
    const b = (await nodes.nth(2).boundingBox())!;
    await page.touchscreen.tap(a.x + a.width / 2 + 30, (a.y + a.height + b.y) / 2);
    await page.waitForTimeout(400);
    expect((await lane(page)).width).toBeLessThan(UNTOUCHED_AT_MOST);
  });
});

test('each project title on the home page is set like the heading above it: the serif, regular weight, same size', async ({ page }) => {
  for (const width of [1200, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const home = page.getByRole('region', { name: 'Stage path' });
    const style = (el: Element) => {
      const s = getComputedStyle(el);
      return { family: s.fontFamily, weight: s.fontWeight, size: s.fontSize, line: s.lineHeight, spacing: s.letterSpacing };
    };
    const title = await home.locator('.stage-cards strong').first().evaluate(style);
    expect(title.family).toContain('Instrument Serif');
    expect(title.weight).toBe('400');
    expect(title).toEqual(await home.locator('.bh-detail h3').evaluate(style));
  }
});

test('a home project card says what the project does, with no year in front', async ({ page }) => {
  await page.goto('/');
  const home = page.getByRole('region', { name: 'Stage path' });
  const buttons = home.locator('ol button');
  for (let i = 0; i < (await buttons.count()); i++) {
    if ((await buttons.nth(i).getAttribute('aria-pressed')) !== 'true') await buttons.nth(i).click();
    for (const line of await home.locator('.stage-cards li p').allInnerTexts()) {
      expect(line).not.toMatch(/\b20\d\d\b/);
      expect(line).not.toContain('·');
      expect(line).toMatch(/^[A-Z]/);
    }
  }
  await expect(home.locator('.stage-cards li p').first()).toHaveText('A private space to understand any topic, keep that understanding, and log decisions for later review.');
});
