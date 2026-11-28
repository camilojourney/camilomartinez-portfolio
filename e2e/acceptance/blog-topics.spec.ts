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

test('the blog opens with what it is for, in one typeface', async ({ page }) => {
  await page.goto('/blog');
  const lede = page.locator('main .lede');
  await expect(lede).toHaveText(
    'AI helps us understand more broadly and explore ideas. A philosophy of how to use it is a fundamental skill.',
  );
  await expect(lede.locator('em')).toHaveCount(0);
  await expect(
    page.getByText('I write here about what I find important: AI, my personal philosophy, or both, and how to think about them.'),
  ).toBeVisible();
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
