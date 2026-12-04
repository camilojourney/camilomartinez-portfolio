import { test, expect, type Locator } from '@playwright/test';

async function expectContrast(text: Locator, background: Locator) {
  await expect(text).toHaveCSS('text-decoration-line', 'underline');
  const backgroundColor = await background.evaluate((element) => getComputedStyle(element).backgroundColor);
  const ratio = await text.evaluate((element, backdrop) => {
    const luminance = (color: string) => {
      const channels = (color.match(/[\d.]+/g) || []).slice(0, 3).map(Number).map((value) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
    };
    const foreground = luminance(getComputedStyle(element).color);
    const background = luminance(backdrop);
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  }, backgroundColor);
  expect(ratio).toBeGreaterThanOrEqual(4.5);
}

for (const width of [390, 1200]) {
  test(`the fitness dashboard keeps its 44px chat launcher without an overlapping hint at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/apps/fitness-dashboard');
    const launcher = page.getByRole('button', { name: 'Chat with AI assistant', exact: true });
    await expect(launcher).toBeVisible();
    await expect(page.getByText('Ask how I test AI workflows.', { exact: true })).toHaveCount(0);
    const box = await launcher.boundingBox();
    expect(box).toMatchObject({ width: 44, height: 44 });
    await launcher.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
  });
}

test('the homepage teaser yields to reading on scroll', async ({ page }) => {
  await page.goto('/');
  const teaser = page.getByRole('button', { name: /Ask how I test AI workflows/ });
  await expect(teaser).toBeVisible();
  await page.mouse.wheel(0, 400);
  await expect(teaser).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Chat with AI assistant', exact: true })).toBeVisible();
});

for (const key of ['Enter', 'Space']) {
  test(`keyboard ${key} dismisses the teaser without opening chat`, async ({ page }) => {
    await page.goto('/');
    const dismiss = page.getByRole('button', { name: 'Dismiss', exact: true });
    await dismiss.focus();
    await dismiss.press(key);
    await expect(dismiss).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Chat with AI assistant', exact: true })).toBeVisible();
  });
}

test('keyboard activation of the teaser still opens chat', async ({ page }) => {
  await page.goto('/');
  const teaser = page.getByRole('button', { name: /Ask how I test AI workflows/ });
  await teaser.focus();
  await teaser.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
});

for (const submission of ['input', 'send', 'suggestion', 'retry']) {
  test(`Escape cancels a pending ${submission} request and allows another question`, async ({ page }) => {
    let release: () => void = () => {};
    const pending = new Promise<void>((resolve) => { release = resolve; });
    let requests = 0;
    const pendingRequest = submission === 'retry' ? 2 : 1;
    await page.route('**/api/chat', async (route) => {
      // Only questions are counted. Reading how many are left goes to the real route.
      if (route.request().method() === 'GET') {
        await route.continue();
        return;
      }
      requests += 1;
      if (submission === 'retry' && requests === 1) {
        await route.fulfill({ status: 503, json: { error: 'Temporarily unavailable' } });
        return;
      }
      if (requests === pendingRequest) {
        await pending;
        await route.abort().catch(() => {});
        return;
      }
      await route.fulfill({
        contentType: 'text/event-stream',
        body: 'data: {"content":"Ready for another question."}\n\ndata: [DONE]\n\n',
      });
    });

    try {
      await page.goto('/');
      await page.getByRole('button', { name: 'Chat with AI assistant', exact: true }).click();
      const input = page.getByRole('textbox', { name: 'Your question' });
      if (submission === 'suggestion') {
        await page.getByRole('button', { name: 'How do you test an AI workflow?', exact: true }).press('Enter');
      } else {
        await input.fill('Tell me about your work');
        if (submission === 'send') {
          await page.getByRole('button', { name: 'Send message', exact: true }).click();
        } else {
          await input.press('Enter');
        }
        if (submission === 'retry') {
          await page.getByRole('button', { name: 'Retry last question', exact: true }).press('Enter');
        }
      }
      await expect(input).toBeDisabled();
      await expect.poll(() => requests).toBe(pendingRequest);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.getByRole('button', { name: 'Chat with AI assistant', exact: true }).click();
      await expect(input).toBeEnabled();
      await expect(page.getByLabel('Thinking', { exact: true })).toHaveCount(0);
      release();
      await input.fill('Another question');
      await input.press('Enter');
      await expect(page.getByRole('dialog')).toContainText('Ready for another question.');
      await expect(input).toBeEnabled();
    } finally {
      release();
      await page.unrouteAll({ behavior: 'wait' });
    }
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`${theme} semantic text pairs and rendered chat links retain AA contrast`, async ({ page }) => {
    await page.route('**/api/chat', (route) => route.fulfill({
      contentType: 'text/event-stream',
      body: 'data: {"content":"See [my work](/projects)."}\n\ndata: [DONE]\n\n',
    }));
    await page.goto('/');
    await page.evaluate((theme) => document.documentElement.setAttribute('data-theme', theme), theme);

    const pairs = await page.evaluate(() => {
      const fixture = document.createElement('div');
      fixture.id = 'contrast-contract';
      const pairs: Array<{ foreground: string; background: string; ratio: number }> = [];
      const measure = (foreground: string, background: string) => {
        const surface = document.createElement('div');
        const label = document.createElement('span');
        surface.style.backgroundColor = `rgb(var(--${background}))`;
        label.style.color = foreground === 'sh-comment' ? 'var(--sh-comment)' : `rgb(var(--${foreground}))`;
        label.textContent = foreground;
        surface.append(label);
        fixture.append(surface);
        const luminance = (color: string) => {
          const channels = (color.match(/[\d.]+/g) || []).slice(0, 3).map(Number).map((value) => {
            const channel = value / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          });
          return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
        };
        const a = luminance(getComputedStyle(label).color);
        const b = luminance(getComputedStyle(surface).backgroundColor);
        pairs.push({ foreground, background, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) });
      };
      document.body.append(fixture);
      for (const background of ['page', 'surface', 'surface-2']) {
        for (const foreground of ['ink', 'muted', 'accent', 'live', 'warn', 'danger', 'sh-comment']) {
          measure(foreground, background);
        }
      }
      measure('page', 'ink');
      measure('accent-ink', 'accent');
      fixture.remove();
      return pairs;
    });
    expect(pairs.filter(({ ratio }) => ratio < 4.5)).toEqual([]);

    await page.getByRole('button', { name: 'Chat with AI assistant', exact: true }).click();
    const input = page.getByRole('textbox', { name: 'Your question' });
    await input.fill('Please review https://example.com');
    await input.press('Enter');
    const user = page.locator('[data-chat-message-role="user"]').last();
    const assistant = page.locator('[data-chat-message-role="assistant"]').last();
    await expect(assistant.getByRole('link', { name: 'my work' })).toBeVisible();
    await expectContrast(user.getByRole('link'), user);
    await expectContrast(assistant.getByRole('link'), assistant);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `test-results/review-chat-${theme}.png` });
  });
}

test('Focus Time retains its benefit and preview content', async ({ page }) => {
  await page.goto('/apps/focus-time');
  for (const heading of ['Boost Awareness', 'Sharpen Focus', 'Enhance Insights', 'App Preview']) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
  await expect(page.getByText('Periodic check-ins every 15 minutes', { exact: true })).toBeVisible();
  await expect(page.getByText('Stay grounded during hyperfocus', { exact: true })).toBeVisible();
  await expect(page.getByText('Review your focus patterns', { exact: true })).toBeVisible();
  await expect(page.getByText('Check-in ready', { exact: true })).toBeVisible();
});

test('Focus Time offers only the download that exists', async ({ page, request }) => {
  await page.goto('/apps/focus-time');
  const download = page.getByRole('link', { name: 'Download for macOS', exact: true });
  await expect(download).toHaveAttribute('href', 'https://github.com/camilojourney/Focusing-App/releases/download/v1.0.0/Hyper.Awareness_1.0.0_aarch64.dmg');
  // There is no Windows build in the repository, so the page offers none.
  await expect(page.getByText(/Windows/)).toHaveCount(0);
  for (const href of await page.locator('a[href^="/downloads/"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')!))) {
    expect((await request.get(href)).status(), href).toBe(200);
  }
  // The Apps index is deleted; the way back is the Work page.
  await expect(page.getByRole('link', { name: 'All projects', exact: true })).toHaveAttribute('href', '/projects');
});

test('the chat launcher is as small as a touch target allows, with its hint pointing at its centre', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const launcher = page.getByRole('button', { name: 'Chat with AI assistant', exact: true });
  const box = (await launcher.boundingBox())!;
  expect(box.width).toBe(44);
  expect(box.height).toBe(44);
  const pointer = (await page.locator('[data-chat-widget] [role="button"] > span[aria-hidden]').boundingBox())!;
  expect(Math.abs(pointer.x + pointer.width / 2 - (box.x + box.width / 2))).toBeLessThanOrEqual(1);
});
