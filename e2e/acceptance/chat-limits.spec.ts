import { test, expect, type Page, type Route } from '@playwright/test';

/**
 * What a visitor sees of the assistant's limits. The chat route is replaced in every test, so no
 * test here can reach a model or a database: each one decides what the server says.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const soon = (ms: number) => new Date(Date.now() + ms).toISOString();
const quota = (remainingDay: number, remainingWeek: number) => ({
  remainingDay, remainingWeek, dayReset: soon(5 * HOUR + 12 * MINUTE), weekReset: soon(3 * 24 * HOUR),
});
const answer = (text: string, left: ReturnType<typeof quota>) => ({
  status: 200,
  headers: { 'content-type': 'text/event-stream', 'x-chat-quota': JSON.stringify(left) },
  body: `data: ${JSON.stringify({ content: text })}\n\ndata: [DONE]\n\n`,
});
const json = (status: number, body: unknown, headers: Record<string, string> = {}) => ({
  status, headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
});

type Reply = Parameters<Route['fulfill']>[0];

/** Answers GET with `status` and each POST with the next of `posts`. Returns the questions that were sent. */
async function serve(page: Page, status: Reply, posts: Reply[] = []) {
  const asked: string[] = [];
  await page.route('**/api/chat', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill(status);
    asked.push(route.request().postDataJSON().message);
    const next = posts.shift();
    if (!next) throw new Error('The widget asked a question the test did not expect.');
    return route.fulfill(next);
  });
  return asked;
}

async function open(page: Page) {
  await page.goto('/');
  // A click before the page is interactive is lost.
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /Chat with AI assistant/i }).click();
  const widget = page.locator('[data-chat-widget]');
  return { widget, footer: widget.locator('[data-chat-quota]'), input: widget.getByPlaceholder(/Ask anything/i) };
}

async function ask(input: ReturnType<Page['getByPlaceholder']>, question: string) {
  await input.fill(question);
  await input.press('Enter');
}

test.describe('The assistant\'s question limits', () => {
  test('shows how many questions are left and counts down to the reset', async ({ page }) => {
    await serve(page, json(200, { quota: quota(7, 25), limit: null }));
    const { footer, input } = await open(page);

    await expect(footer).toContainText('7 of 10 questions left today, 25 of 30 this week.');
    await expect(footer).toContainText(/Today's count resets in 5h 1[12]m\./);
    await expect(input).toBeEnabled();
  });

  test('updates the count from each answer', async ({ page }) => {
    const asked = await serve(page, json(200, { quota: quota(7, 25), limit: null }), [answer('Six projects.', quota(6, 24))]);
    const { widget, footer, input } = await open(page);

    await ask(input, 'What did you build?');

    await expect(widget).toContainText('Six projects.');
    await expect(footer).toContainText('6 of 10 questions left today, 24 of 30 this week.');
    expect(asked).toEqual(['What did you build?']);
  });

  test('a late opening status cannot give back the last question already spent', async ({ page }) => {
    let releaseStatus!: () => void;
    const openingStatus = new Promise<void>(resolve => { releaseStatus = resolve; });
    await page.route('**/api/chat', async route => {
      if (route.request().method() === 'POST') return route.fulfill(answer('Yes.', quota(0, 19)));
      await openingStatus;
      return route.fulfill(json(200, { quota: quota(1, 20), limit: null }));
    });
    const { footer, input } = await open(page);
    await ask(input, 'Are you available?');
    await expect(input).toBeDisabled();
    await expect(footer).toContainText('0 of 10 questions left today');

    const delivered = page.waitForResponse(res => res.url().endsWith('/api/chat') && res.request().method() === 'GET');
    releaseStatus();
    await (await delivered).finished();
    await page.waitForLoadState('networkidle');
    await expect(footer).toContainText('0 of 10 questions left today');
    await expect(input).toBeDisabled();
  });

  test('after the last question of the day, locks the input and says when to come back', async ({ page }) => {
    const asked = await serve(page, json(200, { quota: quota(1, 20), limit: null }), [answer('Yes, immediately.', quota(0, 19))]);
    const { widget, footer, input } = await open(page);

    await ask(input, 'Are you available?');

    await expect(widget).toContainText('Yes, immediately.');
    await expect(footer).toContainText('0 of 10 questions left today, 19 of 30 this week.');
    await expect(footer).toContainText(/You can ask again in 5h 1[12]m\./);
    await expect(input).toBeDisabled();
    await expect(widget.getByRole('button', { name: 'Send message' })).toBeDisabled();
    // The conversation stays readable and no further question was sent.
    await expect(widget).toContainText('Are you available?');
    expect(asked).toHaveLength(1);
  });

  test('a refused question keeps the conversation, explains itself and unlocks when the wait ends', async ({ page }) => {
    const message = 'That is a lot of questions in one minute. Wait a moment, then ask again.';
    await serve(page, json(200, { quota: quota(7, 25), limit: null }), [
      answer('Six projects.', quota(6, 24)),
      json(429, { error: 'minute_limit', message, resetAt: soon(6_000) }, { 'x-chat-quota': JSON.stringify(quota(6, 24)), 'retry-after': '6' }),
      answer('Syncloom is one of them.', quota(5, 23)),
    ]);
    const { widget, footer, input } = await open(page);
    await ask(input, 'What did you build?');
    await expect(widget).toContainText('Six projects.');

    await ask(input, 'And Syncloom?');

    await expect(widget).toContainText(message);
    await expect(widget).toContainText('Six projects.');
    await expect(footer).toContainText(/You can ask again in [1-6]s\./);
    await expect(input).toBeDisabled();

    // The widget asks the server again once the countdown ends; the test's GET says all is well.
    await expect(input).toBeEnabled({ timeout: 12_000 });
    await expect(footer).toContainText('7 of 10 questions left today');
    await ask(input, 'And Syncloom?');
    await expect(widget).toContainText('Syncloom is one of them.');
  });

  test('when the week\'s budget is used up, says so on opening and offers the email', async ({ page }) => {
    const message = 'I have used up this week\'s budget for answers. You can still read [my projects](/projects) or email me at [juancamilomabe@gmail.com](mailto:juancamilomabe@gmail.com).';
    const asked = await serve(page, json(200, { quota: quota(7, 25), limit: { error: 'weekly_budget', message, resetAt: soon(3 * 24 * HOUR) } }));
    const { widget, footer, input } = await open(page);

    await expect(widget).toContainText('I have used up this week\'s budget for answers.');
    await expect(widget.getByRole('link', { name: 'juancamilomabe@gmail.com' })).toHaveAttribute('href', 'mailto:juancamilomabe@gmail.com');
    await expect(widget.getByRole('link', { name: 'my projects' })).toHaveAttribute('href', '/projects');
    // Only the wait: the visitor's own count means nothing while the site's budget is used up.
    await expect(footer).toHaveText(/^You can ask again in 2d 23h\.$/);
    await expect(input).toBeDisabled();
    // The suggested questions are gone: they could not be asked.
    await expect(widget.getByRole('button', { name: 'What did you build?' })).toHaveCount(0);
    expect(asked).toEqual([]);
  });

  test('a visitor who opens it with no questions left is offered none to click', async ({ page }) => {
    const asked = await serve(page, json(200, { quota: quota(0, 19), limit: null }));
    const { widget, footer, input } = await open(page);

    await expect(footer).toContainText('0 of 10 questions left today, 19 of 30 this week.');
    await expect(footer).toContainText(/You can ask again in 5h 1[12]m\./);
    await expect(input).toBeDisabled();
    await expect(widget.getByRole('button', { name: 'What did you build?' })).toHaveCount(0);
    expect(asked).toEqual([]);
  });

  test('when the assistant is off, states the general limits and answers with the fallback', async ({ page }) => {
    const fallback = 'AI service is temporarily unavailable, but here is the direct answer: Camilo is open to AI evaluation, implementation and deployment roles in NYC, including remote/hybrid teams. Reach him at [juancamilomabe@gmail.com](mailto:juancamilomabe@gmail.com).';
    await serve(page, json(503, { error: 'assistant_unavailable' }), [{
      status: 503,
      headers: { 'content-type': 'text/event-stream' },
      body: `data: ${JSON.stringify({ error: 'assistant_unavailable', content: fallback })}\n\ndata: [DONE]\n\n`,
    }]);
    const { widget, footer, input } = await open(page);

    await expect(footer).toHaveText('Up to 10 questions a day, 30 a week.');
    await ask(input, 'What roles are you open to?');

    await expect(widget).toContainText('AI service is temporarily unavailable');
    await expect(widget.getByRole('link', { name: 'juancamilomabe@gmail.com' })).toHaveAttribute('href', 'mailto:juancamilomabe@gmail.com');
    await expect(widget.getByRole('button', { name: 'Retry last question' })).toBeVisible();
    await expect(input).toBeEnabled();
  });

  test('the footer fits the widget on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await serve(page, json(200, { quota: quota(0, 19), limit: null }));
    const { widget, footer } = await open(page);

    await expect(footer).toContainText('You can ask again in');
    const fits = await widget.evaluate((el) => {
      const dialog = el.querySelector('[role="dialog"]')!;
      const note = el.querySelector('[data-chat-quota]')!;
      return dialog.scrollWidth <= dialog.clientWidth && note.getBoundingClientRect().right <= dialog.getBoundingClientRect().right
        && document.documentElement.scrollWidth <= window.innerWidth;
    });
    expect(fits).toBe(true);
  });
});
