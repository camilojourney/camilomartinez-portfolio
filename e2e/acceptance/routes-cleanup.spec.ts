import { test, expect, type Locator } from '@playwright/test';

// The owner's route review of 2026-11-30: what was deleted, and what the kept pages now connect to.

test('deleted pages answer 404', async ({ request }) => {
  for (const gone of [
    '/apps',
    '/apps/social-media-pipeline',
    '/apps/think-clear',
    '/apps/trading-bot',
    '/projects/social-media-pipeline',
    '/projects/trading-bot',
    '/projects/ai-content-creator',
    '/projects/rag-system',
    '/tools/social-media-pipeline',
    '/ai-trainer',
    '/api-test',
    '/test-simple',
    '/apps/whoop-app',
  ]) {
    expect((await request.get(gone, { maxRedirects: 0 })).status(), gone).toBe(404);
  }
});

test('the old addresses still forward, though the pages behind them are deleted', async ({ request, page }) => {
  for (const [old, target] of [
    ['/tools', '/projects'],
    ['/live-data', '/apps/fitness-dashboard'],
    ['/whoop-dashboard', '/apps/fitness-dashboard'],
  ]) {
    const forward = await request.get(old, { maxRedirects: 0 });
    expect(forward.status(), old).toBe(301);
    expect(new URL(forward.headers().location, 'http://portfolio.test').pathname, old).toBe(target);
  }
  await page.goto('/tools');
  await expect(page.getByRole('region', { name: 'Project catalogue' })).toBeVisible();
});

test('no page links to a deleted page', async ({ page }) => {
  const deleted = /^\/(apps|apps\/(social-media-pipeline|think-clear|trading-bot)|projects\/(social-media-pipeline|trading-bot|ai-content-creator|think-clear|rag-system)|tools\/social-media-pipeline|ai-trainer|api-test|test-simple|apps\/whoop-app)\/?$/;
  for (const route of ['/', '/projects', '/about', '/contact', '/bookshelf', '/apps/focus-time', '/apps/astoria-conquest', '/projects/focus-time', '/projects/genpeli', '/projects/data-analytics-portfolio']) {
    await page.goto(route);
    const links = await page.locator('a[href^="/"]').evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href')!.split(/[?#]/)[0]));
    expect(links.filter((href) => deleted.test(href)), route).toEqual([]);
  }
});

test('About shows the bookshelf', async ({ page }) => {
  await page.goto('/about');
  const shelf = page.getByRole('region', { name: 'Bookshelf', exact: true });
  await shelf.getByRole('link', { name: /bookshelf/i }).click();
  await expect(page).toHaveURL(/\/bookshelf$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Bookshelf' })).toBeVisible();
});

// Every row of the contact card and where a press on it leads.
const rows: Array<[RegExp, string]> = [
  [/Save my contact/, '/juan-camilo-martinez-contact.vcf'],
  [/Call or text/, 'tel:+19173599960'],
  [/Email me/, 'mailto:juancamilomabe@gmail.com'],
  [/Connect on LinkedIn/, 'https://www.linkedin.com/in/camilomartinez-ai/'],
  [/Follow on Instagram/, 'https://www.instagram.com/camiloexperience/'],
];
/** Whether the card's background has drawn anything. */
const painted = (canvas: Locator) =>
  canvas.evaluate((node) => {
    const el = node as HTMLCanvasElement;
    if (!el.width || !el.height) return false;
    return el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data.some((value) => value > 0);
  });
const picture = (canvas: Locator) => canvas.evaluate((node) => (node as HTMLCanvasElement).toDataURL());

for (const width of [390, 1200]) {
  test(`Contact puts "Save my contact" beside Connect on LinkedIn, and it opens the Connect card as a popup at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/contact');
    const open = page.getByRole('button', { name: 'Save my contact', exact: true });
    const card = page.getByRole('dialog', { name: 'Camilo Martinez' });
    await expect(card).toBeHidden();

    // The owner's note of 2026-12-03: the button sits beside Connect on LinkedIn, in the page's opening actions.
    const linkedin = page.locator('main header').getByRole('link', { name: 'Connect on LinkedIn', exact: true });
    // The opening rises into place, so the two are compared once they are at rest.
    await expect
      .poll(async () => Math.abs((await linkedin.boundingBox())!.y - (await open.boundingBox())!.y))
      .toBeLessThanOrEqual(1);
    const [link, button] = [(await linkedin.boundingBox())!, (await open.boundingBox())!];
    expect(Math.abs(link.height - button.height)).toBeLessThanOrEqual(1);
    expect(button.x).toBeGreaterThanOrEqual(link.x + link.width);
    expect(button.x - (link.x + link.width)).toBeLessThanOrEqual(16);
    // It is told apart from the ink and outline buttons by its metal-blue face.
    expect(await open.evaluate((node) => getComputedStyle(node).backgroundImage)).toContain('linear-gradient');
    // The paragraph that used to introduce the card is gone, and nothing is left where it stood.
    await expect(page.getByText(/Take my details with you/)).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Save my contact' })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await open.click();
    await expect(card).toBeVisible();
    for (const [name, href] of rows) await expect(card.getByRole('link', { name }), String(name)).toHaveAttribute('href', href);
    // The popup is the same moving card as the standalone one. It is already on Contact, so it does not link there.
    await expect.poll(() => painted(card.locator('canvas'))).toBe(true);
    await expect(card.getByRole('link', { name: 'Open my contact page' })).toHaveCount(0);
    const box = (await card.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(844);

    await page.keyboard.press('Escape');
    await expect(card).toBeHidden();
    await expect(open).toBeFocused();

    await open.click();
    await card.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(card).toBeHidden();
    // The popup is part of Contact, so the page keeps its footer. The standalone card hides it.
    await expect(page.getByRole('contentinfo')).toBeVisible();
  });
}

test('on a short screen the whole contact popup can be reached', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 520 });
  await page.goto('/contact');
  await page.getByRole('button', { name: 'Save my contact', exact: true }).click();
  const card = page.getByRole('dialog', { name: 'Camilo Martinez' });
  await expect(card.getByRole('button', { name: 'Close', exact: true })).toBeInViewport();
  const last = card.getByRole('link', { name: /Follow on Instagram/ });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  await card.getByRole('button', { name: 'Close', exact: true }).scrollIntoViewIfNeeded();
  await expect(card.getByRole('button', { name: 'Close', exact: true })).toBeInViewport({ ratio: 1 });
});

test('the standalone Connect card still stands alone behind its QR code', async ({ page }) => {
  await page.goto('/connect');
  await expect(page.getByRole('heading', { level: 1, name: 'Camilo Martinez' })).toBeVisible();
  for (const [name, href] of rows) await expect(page.getByRole('link', { name }), String(name)).toHaveAttribute('href', href);
  await expect(page.getByRole('link', { name: 'Open my contact page' })).toHaveAttribute('href', '/contact');
  await expect(page.getByRole('contentinfo')).toBeHidden();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

for (const theme of ['light', 'dark']) {
  test(`the Connect card is dark with a moving background of linked points, in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
    await page.goto('/connect');
    const stage = page.locator('[data-connect-page]');
    expect(await stage.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(20, 20, 18)');
    const canvas = stage.locator('canvas');
    await expect.poll(() => painted(canvas)).toBe(true);
    const first = await picture(canvas);
    await expect.poll(() => picture(canvas)).not.toBe(first);
    // The background is decoration: a press goes through it to the rows.
    await expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(await canvas.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
  });
}

test('the Connect card background holds still for a visitor who turned motion off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/connect');
  const canvas = page.locator('[data-connect-page] canvas');
  await expect.poll(() => painted(canvas)).toBe(true);
  const first = await picture(canvas);
  await page.waitForTimeout(600);
  expect(await picture(canvas)).toBe(first);
});

test('the legal pages give the one contact address', async ({ page }) => {
  for (const route of ['/privacy-policy', '/terms-of-service']) {
    await page.goto(route);
    await expect(page.locator('main'), route).toContainText('juancamilomabe@gmail.com');
    await expect(page.locator('main'), route).not.toContainText('@camilomartinez.co');
  }
});

test('the owner sign-in and its error page are kept out of search results and off every page', async ({ page }) => {
  for (const hidden of ['/signin', '/auth/error']) {
    await page.goto(hidden);
    await expect(page.locator('meta[name="robots"]'), hidden).toHaveAttribute('content', /noindex/);
  }
  for (const route of ['/', '/projects', '/about', '/contact', '/apps/fitness-dashboard']) {
    await page.goto(route);
    await expect(page.locator('a[href^="/signin"], a[href^="/auth/"], a[href^="/api/auth/"]'), route).toHaveCount(0);
  }
});
