import { test, expect, type Page } from '@playwright/test';

// The blog has no posts yet. How the topic filter lists and counts posts is covered in
// src/components/features/blog/__tests__/blog-index.test.tsx, with posts made up for the test.
const note = (page: Page) => page.getByRole('complementary', { name: 'About this blog' });
const posts = (page: Page) => page.getByRole('region', { name: 'Posts' });

test('what the blog is for is a small note, in one typeface', async ({ page }) => {
  await page.goto('/blog');
  await expect(note(page).locator('p')).toHaveText([
    'AI helps us understand more broadly and explore ideas. A philosophy of how to use it is a fundamental skill.',
    'I write here about what I find important: AI, my personal philosophy, or both, and how to think about them.',
  ]);
  await expect(note(page).locator('em')).toHaveCount(0);
});

for (const width of [390, 1280]) {
  test(`with no posts the blog says so and points at the work, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/blog');
    await expect(page.getByRole('heading', { level: 1, name: 'Blog' })).toBeVisible();
    await expect(posts(page).getByRole('heading', { level: 2, name: 'No posts yet' })).toBeVisible();
    await expect(posts(page)).toContainText('The first ones are being written. Until then, my projects show how I think about AI.');
    await expect(posts(page).getByRole('link', { name: 'See my work' })).toHaveAttribute('href', '/projects');
    await expect(posts(page).locator('article')).toHaveCount(0);
    // The topic filter has nothing to filter, so it is not shown.
    await expect(page.getByRole('navigation', { name: 'Filter posts by topic' })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const [aside, empty] = await Promise.all(
      [note(page), posts(page)].map((part) => part.evaluate((el) => el.getBoundingClientRect().toJSON())),
    );
    if (width < 1024) expect(aside!.bottom).toBeLessThanOrEqual(empty!.top);
    else expect(aside!.right).toBeLessThan(empty!.left);
  });
}

test('the three sample posts are gone', async ({ request }) => {
  for (const slug of ['vim', 'static-typing', 'spaces-vs-tabs']) {
    expect((await request.get(`/blog/${slug}`)).status(), slug).toBe(404);
  }
});

test('the two old topic addresses open the blog, and a made-up topic is not a page', async ({ page }) => {
  for (const topic of ['tools', 'programming']) {
    await page.goto(`/blog/topic/${topic}`);
    await expect(page, topic).toHaveURL(/\/blog$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Blog' })).toBeVisible();
  }
  const response = await page.goto('/blog/topic/nothing-written-here');
  expect(response!.status()).toBe(404);
});

test('the feed stays and is empty, and the sitemap lists no post or topic', async ({ request }) => {
  const feed = await request.get('/rss');
  expect(feed.status()).toBe(200);
  expect(await feed.text()).not.toContain('<item>');
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/blog</loc>');
  expect(sitemap).not.toMatch(/\/blog\/[^<]+<\/loc>/);
});
