import { test, expect } from '@playwright/test';

test.describe('About & Chatbot', () => {
  test('About opens the site\'s one assistant, and holds no chat of its own', async ({ page }) => {
    await page.goto('/about');
    await page.waitForLoadState('networkidle');
    const section = page.locator('main .panel');
    await expect(section.getByRole('textbox')).toHaveCount(0);

    await section.getByRole('button', { name: 'Open the assistant' }).click();

    const assistant = page.getByRole('dialog', { name: "Chat with Camilo's assistant" });
    await expect(assistant).toHaveCount(1);
    await expect(page.locator('[data-chat-widget]')).toHaveCount(1);
    await expect(page.getByRole('textbox')).toHaveCount(1);
    await expect(assistant.getByPlaceholder(/Ask anything/i)).toBeFocused();
    // The footer says how many questions a visitor gets, whether or not the server knows their count.
    await expect(assistant).toContainText(/questions (a day|left today)/);
  });

  test('AC-018: About page loads', async ({ page }) => {
    await page.goto('/about');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveTitle(/^About \| Camilo Martinez$/);
    await expect(page.getByRole('heading', { name: 'About Camilo' })).toBeVisible();
  });

  test('AC-026: Chatbot renders on about page', async ({ page }) => {
    await page.goto('/about');
    await page.waitForLoadState('networkidle');
    // ChatWidget is a floating button - click to open, then check input appears
    const chatButton = page.getByRole('button', { name: /Chat with AI assistant/i });
    await expect(chatButton).toBeVisible({ timeout: 10000 });
    await chatButton.click();
    await expect(page.getByPlaceholder(/Ask anything/i)).toBeVisible();
  });

  test('recruiter fallback: Chatbot gives a conversion-useful recovery when chat API is unavailable', async ({ page }) => {
    await page.route('**/api/chat', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'service unavailable' }),
        });
        return;
      }

      await route.continue();
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const chatWidget = page.locator('[data-chat-widget]');
    await page.getByRole('button', { name: /Chat with AI assistant/i }).click();
    await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible();

    const input = page.getByPlaceholder(/Ask anything/i);
    await input.fill('Are you available for an AI Engineer interview?');
    await input.press('Enter');

    await expect(chatWidget).toContainText(/AI service is unavailable|AI service.*temporarily unavailable/i);
    await expect(chatWidget).toContainText(/open to AI evaluation, implementation and deployment roles/i);
    await expect(chatWidget).toContainText(/NYC|New York/i);
    await expect(chatWidget).toContainText(/remote\/hybrid|remote or hybrid|hybrid.*remote/i);

    const emailLink = chatWidget.getByRole('link', { name: /juancamilomabe@gmail\.com/i });
    await expect(emailLink).toHaveAttribute('href', /^mailto:juancamilomabe@gmail\.com(?:\?|$)/);
  });
});

test.describe('About page says what the profile says', () => {
  test('opens at the top, not scrolled down to the chat', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/about');
    await page.waitForLoadState('networkidle');
    // The chat used to pull the page down to itself about a second after load.
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.getByRole('heading', { name: 'About Camilo' })).toBeInViewport();
  });

  test('states the profile facts with none of the retired claims', async ({ page }) => {
    await page.goto('/about');
    const main = page.locator('main');
    // The home page already opens with the identity line, so About does not repeat it.
    await expect(main).not.toContainText('AI evaluation and implementation analyst who designs tests');
    await expect(main).toContainText('Open to AI evaluation, implementation and deployment roles');
    await expect(main).toContainText('Universidad Industrial de Santander');
    for (const retired of [/Applied AI/i, /46 papers/i, /Astoria/i, /production/i, /real people use/i, /2018/]) {
      await expect(main).not.toContainText(retired);
    }
  });

  test('the facts sit beside the title, two columns left of the Timeline below', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/about');
    const box = (locator: import('@playwright/test').Locator) => locator.evaluate((el) => el.getBoundingClientRect().toJSON());
    const facts = await box(page.locator('main header dl'));
    const title = await box(page.getByRole('heading', { name: 'About Camilo' }));
    const timeline = await box(page.getByRole('heading', { name: 'Timeline', exact: true }));
    // The page is 1152px wide here, in twelve columns 64px apart: (1152 - 11 * 64) / 12 + 64 = 101.33px a step.
    expect(timeline.left - facts.left).toBeCloseTo(2 * 101.33, 0);
    expect(facts.left).toBeGreaterThan(title.right);
    expect(facts.right).toBeCloseTo(timeline.left + 5 * 101.33 - 64, 0);
  });

  test('Education lists the two degrees as two bullet points, one line each', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/about');
    const degrees = page.locator('main header dl').getByRole('listitem');
    await expect(degrees).toHaveText([
      'MS Business Analytics, Baruch College',
      'BS Petroleum Engineering, Universidad Industrial de Santander',
    ]);
    const drawn = await degrees.evaluateAll((items) =>
      items.map((item) => {
        const style = getComputedStyle(item);
        return { bullet: style.listStyleType, lines: Math.round(item.getBoundingClientRect().height / parseFloat(style.lineHeight)) };
      }),
    );
    expect(drawn).toEqual([
      { bullet: 'disc', lines: 1 },
      { bullet: 'disc', lines: 1 },
    ]);
  });

  test('the story is headed with the owner\'s question', async ({ page }) => {
    await page.goto('/about');
    await expect(page.getByRole('heading', { name: 'How did I get here?', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The real version' })).toHaveCount(0);
  });

  test('the story and the working rules read as the owner corrected them', async ({ page }) => {
    await page.goto('/about');
    const main = page.locator('main');
    await expect(main).toContainText(
      'Syncloom turns one written idea into posts in English or Spanish. Nothing is published until I approve the exact version, so a draft I edit needs my approval again. Its first version also scored every post with LLM judges and rubrics before it reached me.',
    );
    await expect(main.getByRole('heading', { name: 'Autonomous when it is safe', exact: true })).toBeVisible();
    await expect(main).toContainText(
      "I let a workflow run on its own once it passes its tests, and keep a person's approval on the steps where a mistake would matter.",
    );
    for (const replaced of [/approval belongs to the exact draft/i, /Human review in the loop/, /Nothing goes out until a person/i]) {
      await expect(main).not.toContainText(replaced);
    }
    await expect(main.locator('.panel')).toContainText('Ask about my projects, how I build and test them, or my availability.');
  });

  test('the story says what Invoz was for, and ends with who he is outside of work', async ({ page }) => {
    await page.goto('/about');
    const story = page.getByRole('region', { name: 'How did I get here?' });
    await expect(story).toContainText(
      'which sounds make me harder to understand? My goal was a world where language is no longer a barrier.',
    );
    await expect(story.locator('.prose p').last()).toHaveText(
      'Outside of work, I play sports: mainly running, boxing and lifting. I read a lot. I consider myself ambitious, willing to take risks and learn, and I am always trying to get better.',
    );
  });

  test('the bookshelf button sits to the right of its sentence on a desktop, and under it on a phone', async ({ page }) => {
    const boxes = async (width: number) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/about');
      const band = page.getByRole('region', { name: 'Bookshelf' });
      return {
        text: (await band.getByText('Books that shaped my thinking').boundingBox())!,
        button: (await band.getByRole('link', { name: 'Open my bookshelf' }).boundingBox())!,
        band: (await band.boundingBox())!,
      };
    };
    const wide = await boxes(1200);
    expect(wide.button.x).toBeGreaterThan(wide.text.x + wide.text.width);
    // Flush with the right edge of the section, and level with the sentence.
    expect(Math.abs(wide.button.x + wide.button.width - (wide.band.x + wide.band.width))).toBeLessThanOrEqual(1);
    const middle = (b: { y: number; height: number }) => b.y + b.height / 2;
    expect(Math.abs(middle(wide.button) - middle(wide.text))).toBeLessThanOrEqual(1);
    const phone = await boxes(390);
    expect(phone.button.y).toBeGreaterThanOrEqual(phone.text.y + phone.text.height);
    expect(Math.abs(phone.button.x - phone.text.x)).toBeLessThanOrEqual(1);
  });

  test('the assistant opens by saying personal questions are welcome too', async ({ page }) => {
    await page.goto('/about');
    await page.getByRole('button', { name: /Chat with AI assistant/i }).click();
    await expect(page.locator('[data-chat-message-role="assistant"]').first()).toHaveText(
      'I can answer questions about how I test AI workflows, the projects I built, my availability, or me personally.',
    );
  });

  test('the site is titled Camilo Martinez', async ({ page }) => {
    await page.goto('/about');
    // Away from home the link also carries an arrow; the name itself is what is checked here.
    const name = page.getByRole('link', { name: 'Camilo Martinez, home' });
    await expect(name).toContainText('Camilo Martinez');
    await expect(name).not.toContainText('Juan');
    await expect(page.getByRole('contentinfo')).not.toContainText('Juan Camilo');
  });
});

test.describe('Contact page', () => {
  test('What I bring comes from the profile', async ({ page }) => {
    await page.goto('/contact');
    const bring = page.getByRole('region', { name: 'What I bring' });
    await expect(bring).toContainText('AI evaluation');
    await expect(bring).toContainText('rubrics and LLM judges');
    for (const retired of [/Production AI/i, /46 papers/i, /Multi-agent/i, /Speech ML/i]) {
      await expect(page.locator('main')).not.toContainText(retired);
    }
  });
});

test.describe('About Page Mobile', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('AC-028: About page on mobile', async ({ page }) => {
    await page.goto('/about');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveTitle(/^About \| Camilo Martinez$/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});

test.describe("The chat says what the profile says", () => {
  test('the floating chat introduces him by his role and offers questions he can answer', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Chat with AI assistant/i }).click();
    const widget = page.locator('[data-chat-widget]');
    await expect(widget).toContainText('AI evaluation and implementation analyst');
    await expect(widget.getByRole('button', { name: 'How do you test an AI workflow?', exact: true })).toBeVisible();
    for (const retired of [/Applied AI Engineer/i, /speech ML/i, /multi-agent/i, /AI Engineer roles/i]) {
      await expect(widget).not.toContainText(retired);
    }
  });
});
