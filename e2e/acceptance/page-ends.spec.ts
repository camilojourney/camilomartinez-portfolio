import { test, expect, type Page } from '@playwright/test';

/** How far the footer starts below the end of the page's own content, to the nearest pixel. */
const endSpace = (page: Page) =>
  page.evaluate(() => {
    const footer = document.querySelector('footer[role="contentinfo"]')!;
    const shell = [...document.querySelectorAll('.shell')].filter((el) => !el.closest('header, footer')).at(-1)!;
    return Math.round(footer.getBoundingClientRect().top - shell.firstElementChild!.getBoundingClientRect().bottom);
  });

for (const [width, space] of [
  [1200, 40],
  [390, 32],
] as const) {
  test(`every page ends ${space}px above the footer at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/about', '/projects', '/projects/invoz-ai', '/bookshelf', '/contact', '/apps/focus-time']) {
      await page.goto(route);
      // A page rises into place as it opens, so it is measured once it is at rest.
      await expect.poll(() => endSpace(page), { message: route }).toBe(space);
    }
  });

  test(`the last thing on a page sits ${space}px above the footer at ${width}, with no band of empty space under it`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    // Contact ends on a list row, which keeps its own 20px under the text.
    for (const [route, extra] of [['/', 0], ['/about', 0], ['/projects', 0], ['/apps/focus-time', 0], ['/contact', 20]] as const) {
      await page.goto(route);
      // Sections slide up into place as they are reached, so the end of the page is measured once it is in view and at rest.
      await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
      const gap = () =>
        page.evaluate(() => {
          const footer = document.querySelector('footer[role="contentinfo"]')!.getBoundingClientRect().top;
          const shell = [...document.querySelectorAll('.shell')].filter((el) => !el.closest('header, footer')).at(-1)!;
          const ends = [...shell.querySelectorAll('a, button, p, li, dt, dd')].map((el) => el.getBoundingClientRect().bottom);
          return Math.round(footer - Math.max(...ends));
        });
      await expect.poll(gap, { message: route }).toBe(space + extra);
    }
  });
}

test.describe('the footer on a phone', () => {
  const box = async (page: Page, name: string) =>
    (await page.getByRole('contentinfo').getByText(name, { exact: true }).boundingBox())!;
  /** How many lines the email address takes. A link is 44px tall on a phone whether it holds one line or two. */
  const emailLines = (page: Page) =>
    page.getByRole('contentinfo').locator('a[href^="mailto:"]').evaluate((link) => {
      const range = document.createRange();
      range.selectNodeContents(link);
      return new Set([...range.getClientRects()].map((line) => Math.round(line.top))).size;
    });

  test('puts the page links and the contact links side by side, each still a full tap target', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const footer = page.getByRole('contentinfo');
    const [pages, connect] = [await box(page, 'Pages'), await box(page, 'Connect')];
    expect(Math.abs(pages.y - connect.y)).toBeLessThanOrEqual(1);
    expect(connect.x).toBeGreaterThan(pages.x + pages.width);
    // The name and the role line keep the full width above the two lists.
    const name = (await footer.locator('p.font-serif').boundingBox())!;
    expect(name.y + name.height).toBeLessThanOrEqual(pages.y);
    for (const link of await footer.locator('.grid a').all()) {
      expect((await link.boundingBox())!.height, await link.innerText()).toBeGreaterThanOrEqual(44);
    }
    // The email address is the longest line in the footer: it stays on one line and inside the page.
    expect(await emailLines(page)).toBe(1);
    const email = (await footer.locator('a[href^="mailto:"]').boundingBox())!;
    expect(email.x + email.width).toBeLessThanOrEqual(390);
    expect((await footer.boundingBox())!.height).toBeLessThan(800);
  });

  test('still fits the narrowest phones', async ({ page }) => {
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBeLessThanOrEqual(width);
      const [pages, connect] = [await box(page, 'Pages'), await box(page, 'Connect')];
      expect(Math.abs(pages.y - connect.y), String(width)).toBeLessThanOrEqual(1);
      // No page link reaches into the contact links beside it.
      const bookshelf = (await page.getByRole('contentinfo').getByRole('link', { name: 'Bookshelf' }).boundingBox())!;
      expect(bookshelf.x + bookshelf.width, String(width)).toBeLessThan(connect.x);
      // The address fits on one line down to 360px; narrower than that it may break.
      if (width === 360) expect(await emailLines(page)).toBe(1);
    }
  });

  test('is unchanged on a desktop: the name, the page links and the contact links share one row', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto('/');
    const footer = page.getByRole('contentinfo');
    const name = (await footer.locator('p.font-serif').boundingBox())!;
    const [pages, connect] = [await box(page, 'Pages'), await box(page, 'Connect')];
    expect(Math.abs(pages.y - connect.y)).toBeLessThanOrEqual(1);
    expect(pages.y).toBeLessThan(name.y + name.height);
    expect(pages.x).toBeGreaterThan(name.x + name.width);
    const links = await footer.getByRole('navigation', { name: 'Footer navigation' }).getByRole('link').all();
    const [first, second] = [(await links[0].boundingBox())!, (await links[1].boundingBox())!];
    // The links keep their 8px gap, as before.
    expect(Math.round(second.y - (first.y + first.height))).toBe(8);
  });
});
