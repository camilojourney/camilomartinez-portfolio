import { test, expect, type Page } from '@playwright/test';

const home = (page: Page) => page.getByRole('link', { name: 'Camilo Martinez, home' });
/** How far below the site header the page's title starts. */
const titleDrop = (page: Page) =>
  page.evaluate(() => {
    const header = document.querySelector('header')!.getBoundingClientRect();
    return document.querySelector('#main-content h1')!.getBoundingClientRect().top - header.bottom;
  });

test('away from home the name in the header shows the way back, and at home it does not', async ({ page }) => {
  for (const route of ['/projects', '/projects/syncloom', '/about', '/blog', '/contact']) {
    await page.goto(route);
    await expect(home(page), route).toContainText('←');
  }
  await home(page).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('region', { name: 'Stage path' })).toBeVisible();
  await expect(home(page)).toHaveText('Camilo Martinez');
});

for (const [width, shelfAtMost, studyAtMost] of [
  [1280, 100, 140],
  [390, 80, 140],
] as const) {
  test(`the projects pages open close under the header, with no link back to the stage path, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/projects');
    await expect(page.getByRole('link', { name: /stage path/i })).toHaveCount(0);
    expect(await titleDrop(page)).toBeLessThanOrEqual(shelfAtMost);

    await page.goto('/projects/syncloom');
    await expect(page.getByRole('link', { name: /stage path/i })).toHaveCount(0);
    expect(await titleDrop(page)).toBeLessThanOrEqual(studyAtMost);
  });
}

for (const [width, space] of [
  [1280, 32],
  [390, 24],
] as const) {
  test(`every page starts ${space}px under the header at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/projects', '/projects/syncloom', '/about', '/blog', '/blog/vim', '/contact']) {
      await page.goto(route);
      // Polled, because the first block of some pages slides into place as it appears.
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const header = document.querySelector('header')!;
              const shell = [...document.querySelectorAll('#main-content .shell')].find((el) => !header.contains(el))!;
              // The first thing drawn on the page; a post starts with data for search engines, which draws nothing.
              const first = [...shell.firstElementChild!.children].find((el) => el.getBoundingClientRect().height > 0)!;
              return Math.round(first.getBoundingClientRect().top - header.getBoundingClientRect().bottom);
            }),
          { message: route },
        )
        .toBe(space);
    }
  });
}

test('a project page keeps one quiet link back to the projects', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/projects/syncloom');
  const back = page.getByRole('region', { name: 'Project story' }).getByRole('link', { name: '← Selected projects' });
  await expect(back).toHaveAttribute('href', '/projects');
  // Quiet: small, not underlined, and in the muted text colour, not the accent.
  const look = await back.evaluate((el) => {
    const style = getComputedStyle(el);
    const muted = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim().split(/\s+/).join(', ');
    return { size: style.fontSize, line: style.textDecorationLine, muted: style.color === `rgb(${muted})` };
  });
  expect(look).toEqual({ size: '14px', line: 'none', muted: true });
});

test('a project lists what was built as bullet points', async ({ page }) => {
  await page.goto('/projects/invoz-ai')
  const items = page.locator('.bp-example li')
  await expect(items.first()).toBeVisible()
  expect(await items.count()).toBeGreaterThan(1)
  for (const style of await items.evaluateAll((els) => els.map((el) => getComputedStyle(el).listStyleType))) expect(style).toBe('disc')
})
