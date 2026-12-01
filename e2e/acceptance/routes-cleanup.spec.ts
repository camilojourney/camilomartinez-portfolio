import { test, expect } from '@playwright/test';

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

for (const width of [390, 1200]) {
  test(`Contact ends with "Save my contact", which opens the Connect card as a popup at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/contact');
    const open = page.getByRole('button', { name: 'Save my contact', exact: true });
    const card = page.getByRole('dialog', { name: 'Camilo Martinez' });
    await expect(card).toBeHidden();

    // At the bottom: below everything else the page says, above the site footer.
    const below = await open.evaluate((button) => {
      const top = button.getBoundingClientRect().top;
      const bring = document.querySelector('#bring-heading')!.closest('section')!.getBoundingClientRect().bottom;
      return { afterContent: top >= bring, beforeFooter: top < document.querySelector('footer')!.getBoundingClientRect().top };
    });
    expect(below).toEqual({ afterContent: true, beforeFooter: true });

    await open.click();
    await expect(card).toBeVisible();
    await expect(card.getByRole('link', { name: /Add to Contacts/ })).toHaveAttribute('href', '/juan-camilo-martinez-contact.vcf');
    await expect(card.getByRole('link', { name: /Connect on LinkedIn/ })).toHaveAttribute('href', 'https://www.linkedin.com/in/camilomartinez-ai/');
    await expect(card.getByRole('link', { name: /Follow on Instagram/ })).toHaveAttribute('href', 'https://www.instagram.com/camiloexperience/');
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
  await expect(page.getByRole('link', { name: /Add to Contacts/ })).toHaveAttribute('href', '/juan-camilo-martinez-contact.vcf');
  await expect(page.getByRole('contentinfo')).toBeHidden();
  await expect(page.getByRole('dialog')).toHaveCount(0);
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
