import { test, expect, type Page } from '@playwright/test';

const filter = (page: Page) => page.getByRole('navigation', { name: 'Filter posts by topic' });
const posts = (page: Page) => page.getByRole('region', { name: /^Posts/ }).locator('article');
/** The filter's links as the reader sees them: a name followed by how many posts it has. */
const choices = (page: Page) =>
  filter(page)
    .getByRole('link')
    .evaluateAll((links) =>
      links.map((link) => {
        const [, name, count] = /^(.*?)\s*(\d+)$/.exec(link.textContent!.trim())!;
        return { name: name!, count: Number(count), href: link.getAttribute('href')! };
      }),
    );

const note = (page: Page) => page.getByRole('complementary', { name: 'About this blog' });
const box = (locator: ReturnType<Page['locator']>) => locator.evaluate((el) => el.getBoundingClientRect().toJSON());

test('what the blog is for is a small note, in one typeface', async ({ page }) => {
  await page.goto('/blog');
  await expect(note(page).locator('p')).toHaveText([
    'AI helps us understand more broadly and explore ideas. A philosophy of how to use it is a fundamental skill.',
    'I write here about what I find important: AI, my personal philosophy, or both, and how to think about them.',
  ]);
  await expect(note(page).locator('em')).toHaveCount(0);
  // A note, not an opening line: no larger than the summaries of the posts beside it.
  const size = (locator: ReturnType<Page['locator']>) => locator.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const summary = await size(posts(page).first().locator('p').last());
  for (const line of await note(page).locator('p').all()) expect(await size(line)).toBeLessThanOrEqual(summary);
});

test('on a wide screen the note sits on the left and the posts start level with the title', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const route of ['/blog', '/blog/topic/programming']) {
    await page.goto(route);
    // The title slides up into place as the page appears; wait until it has settled.
    await expect
      .poll(async () => Math.abs((await box(filter(page))).top - (await box(page.getByRole('heading', { level: 1 }))).top), { message: route })
      .toBeLessThanOrEqual(1);
    const [aside, topics, title, first] = await Promise.all([
      box(note(page)),
      box(filter(page)),
      box(page.getByRole('heading', { level: 1 })),
      box(posts(page).first()),
    ]);
    expect(aside.right, route).toBeLessThan(topics.left);
    expect(aside.right, route).toBeLessThan(first.left);
    expect(title.left, route).toBe(aside.left);
  }
});

test('on a phone the note comes before the posts, at the full width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/blog');
  const [aside, topics, first] = await Promise.all([box(note(page)), box(filter(page)), box(posts(page).first())]);
  expect(aside.bottom).toBeLessThanOrEqual(topics.top);
  expect(aside.left).toBe(first.left);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a reader can filter the posts by topic and come back to all of them', async ({ page }) => {
  await page.goto('/blog');
  const [all, ...topics] = await choices(page);
  expect(all).toEqual({ name: 'All', count: await posts(page).count(), href: '/blog' });
  await expect(filter(page).locator('[aria-current="page"]')).toHaveText(/^All/);
  expect(topics.length).toBeGreaterThan(0);
  for (const topic of topics) {
    await filter(page).getByRole('link', { name: new RegExp(`^${topic.name}\\s`) }).click();
    await expect(page).toHaveURL(new RegExp(`${topic.href}$`));
    await expect(filter(page).locator('[aria-current="page"]')).toHaveText(new RegExp(`^${topic.name}`));
    await expect(posts(page)).toHaveCount(topic.count);
    // Every post listed says it is on this topic.
    const filed = await posts(page).locator('.post-topics').allTextContents();
    expect(filed).toHaveLength(topic.count);
    for (const names of filed) expect(names.split(' · ')).toContain(topic.name);
  }
  await filter(page).getByRole('link', { name: /^All\s/ }).click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(posts(page)).toHaveCount(all!.count);
});

test('a post says which topics it is filed under', async ({ page }) => {
  await page.goto('/blog');
  const first = posts(page).first();
  const filed = (await first.locator('.post-topics').textContent())!;
  await first.getByRole('link').click();
  await expect(page.locator('header:has(h1)')).toContainText(filed);
});

test('a topic nobody has written on is not a page', async ({ page }) => {
  const response = await page.goto('/blog/topic/nothing-written-here');
  expect(response!.status()).toBe(404);
});

test('every topic page is in the sitemap', async ({ page, request }) => {
  await page.goto('/blog');
  const [, ...topics] = await choices(page);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const topic of topics) expect(sitemap).toContain(`${topic.href}</loc>`);
});
