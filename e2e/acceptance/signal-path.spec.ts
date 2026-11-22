import { test, expect, type Page } from '@playwright/test';

const STAGES = ['Research', 'Models', 'Pipelines', 'Agents', 'Evaluation', 'Users'];
const MAIL = 'mailto:juancamilomabe@gmail.com?subject=';

const hero = (page: Page) => page.locator('section[aria-labelledby="hero-heading"]');
const stageButton = (page: Page, label: string) => hero(page).getByRole('button', { name: new RegExp(`^${label}:`) });
const projectRows = (page: Page) => page.locator('article[id^="p-"]');

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  // The buttons are server-rendered, so wait for hydration before the first click.
  await expect(hero(page).locator('.signal-sig')).toHaveAttribute('d', /^M/);
}

test.describe('Signal path in the home hero', () => {
  test('shows the headline, six stages in path order with their counts, and all 16 projects', async ({ page }) => {
    await open(page);
    await expect(page.getByRole('heading', { name: 'Where is your AI stuck?', level: 2 })).toBeVisible();
    const buttons = hero(page).locator('.signal-stage');
    await expect(buttons).toHaveCount(6);
    for (const [i, label] of STAGES.entries()) {
      await expect(buttons.nth(i).locator('.signal-label')).toHaveText(label);
      await expect(buttons.nth(i)).toHaveAttribute('aria-pressed', 'false');
    }
    const counts = await buttons.locator('.signal-count').allInnerTexts();
    expect(counts).toEqual(['3', '4', '6', '3', '3', '7']);
    await expect(projectRows(page)).toHaveCount(16);
  });

  test('before a pick the main button is a general consulting email next to a separate Email me', async ({ page }) => {
    await open(page);
    const main = hero(page).getByRole('link', { name: 'Tell me where you are stuck' });
    await expect(main).toHaveAttribute('href', `${MAIL}AI%20implementation%20project`);
    await expect(hero(page).getByRole('link', { name: 'Email me', exact: true })).toHaveAttribute(
      'href',
      `${MAIL}AI%20Engineer%20Opportunity`,
    );
  });

  test('picking Pipelines keeps its 6 projects and folds the email into the one main button', async ({ page }) => {
    await open(page);
    await stageButton(page, 'Pipelines').click();
    await expect(stageButton(page, 'Pipelines')).toHaveAttribute('aria-pressed', 'true');
    await expect(projectRows(page)).toHaveCount(6);
    await expect(page.getByText('Showing 6 of 16 projects', { exact: true })).toBeVisible();

    const main = hero(page).getByRole('link', { name: 'Email me about pipelines' });
    await expect(main).toHaveAttribute('href', `${MAIL}AI%20implementation%20project%3A%20stuck%20at%20pipelines`);
    // One email action in the row: the separate button is gone, LinkedIn and GitHub stay.
    await expect(hero(page).getByRole('link', { name: 'Email me', exact: true })).toHaveCount(0);
    await expect(hero(page).getByRole('link', { name: /^(Tell me where you are stuck|Email me)/ })).toHaveCount(1);
    await expect(hero(page).getByRole('link', { name: 'LinkedIn' })).toBeVisible();
    await expect(hero(page).getByRole('link', { name: 'GitHub' })).toBeVisible();
  });

  test('Users keeps only projects whose live link leaves this site: 7 of 16', async ({ page }) => {
    await open(page);
    await stageButton(page, 'Users').click();
    await expect(projectRows(page)).toHaveCount(7);
    await expect(page.getByText('Showing 7 of 16 projects', { exact: true })).toBeVisible();

    const rows = await projectRows(page).all();
    for (const row of rows) {
      const hrefs = await row.locator('a[href^="http"]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).hostname));
      const leavesSite = hrefs.some((h) => h !== 'camilomartinez.co' && h !== 'www.camilomartinez.co');
      expect(leavesSite, await row.locator('h3').innerText()).toBe(true);
    }
    // The projects whose only live link is a page on this site are gone.
    await expect(projectRows(page).filter({ hasText: 'Focus Time' })).toHaveCount(0);
    await expect(projectRows(page).filter({ hasText: 'Fitness Dashboard' })).toHaveCount(0);
  });

  test('picking the same stage again, and Clear filter, restore all 16 projects and the idle button', async ({ page }) => {
    await open(page);
    await stageButton(page, 'Research').click();
    await expect(projectRows(page)).toHaveCount(3);
    await stageButton(page, 'Research').click();
    await expect(projectRows(page)).toHaveCount(16);

    await stageButton(page, 'Agents').click();
    await expect(projectRows(page)).toHaveCount(3);
    await page.getByRole('button', { name: 'Clear filter' }).click();
    await expect(projectRows(page)).toHaveCount(16);
    await expect(stageButton(page, 'Agents')).toHaveAttribute('aria-pressed', 'false');
    await expect(hero(page).getByRole('link', { name: 'Tell me where you are stuck' })).toBeVisible();
    await expect(hero(page).getByRole('link', { name: 'Email me', exact: true })).toBeVisible();
  });

  test('a section with no match disappears whole, heading included, and the spheres stay', async ({ page }) => {
    await open(page);
    await stageButton(page, 'Evaluation').click(); // Observatory (tier 1), Pilaster (tier 2), Chatbot (tier 3)
    await expect(page.getByRole('heading', { name: 'More projects' })).toBeVisible();
    await stageButton(page, 'Research').click(); // Invoz (tier 1), NLP and HRV (tier 3): no tier 2
    await expect(page.getByRole('heading', { name: 'More projects' })).toHaveCount(0);
    await expect(page.getByTestId('entangled-bloch-spheres')).toBeVisible();
  });

  test('the draft copy carries a visible draft tag', async ({ page }) => {
    await open(page);
    const tags = hero(page).locator('.draft-tag');
    // headline, pitch, main button, caption, path hint
    await expect(tags).toHaveCount(5);
    await stageButton(page, 'Models').click();
    await expect(hero(page).locator('.draft-tag')).toHaveCount(4); // the hint is replaced by the project names
  });

  test('keyboard: a stage toggles with Space and the count is announced', async ({ page }) => {
    await open(page);
    await stageButton(page, 'Models').focus();
    await page.keyboard.press('Space');
    await expect(stageButton(page, 'Models')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('status').filter({ hasText: 'Showing 4 of 16 projects: Models.' })).toHaveCount(1);
  });

  test('a project name in the panel jumps to its row, clear of the sticky header', async ({ page }) => {
    for (const width of [1440, 390]) {
      await open(page, width);
      await stageButton(page, 'Evaluation').click();
      await hero(page).getByRole('link', { name: 'Pilaster' }).click();
      const row = page.locator('#p-pilaster');
      await expect(row).toBeVisible();
      await expect.poll(async () => (await row.boundingBox())?.y ?? -1).toBeGreaterThan(
        await page.locator('header').first().evaluate((h) => h.getBoundingClientRect().bottom - 1),
      );
    }
  });

  test('the wave travels, and holds perfectly still under reduced motion', async ({ page }) => {
    await open(page);
    const sig = hero(page).locator('.signal-sig');
    const a = await sig.getAttribute('d');
    await page.waitForTimeout(300);
    expect(await sig.getAttribute('d')).not.toBe(a);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(200);
    const still = await sig.getAttribute('d');
    await page.waitForTimeout(900);
    expect(await sig.getAttribute('d')).toBe(still);
    // Filtering still works, and the wave still redraws once for the new pick, then rests.
    await stageButton(page, 'Pipelines').click();
    await expect(projectRows(page)).toHaveCount(6);
    await page.waitForTimeout(200);
    const picked = await sig.getAttribute('d');
    await page.waitForTimeout(900);
    expect(await sig.getAttribute('d')).toBe(picked);
  });

  for (const width of [320, 390, 768, 899, 900, 1024, 1440]) {
    test(`no sideways scroll, clipped words or clipped buttons at ${width}px, idle and with a pick`, async ({ page }) => {
      await open(page, width);
      const check = async (state: string) => {
        const problems = await page.evaluate(() => {
          const out: string[] = [];
          const vw = document.documentElement.clientWidth;
          if (document.documentElement.scrollWidth > vw) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth} > ${vw}`);
          const root = document.querySelector('section[aria-labelledby="hero-heading"]');
          root?.querySelectorAll<HTMLElement>('a, button, h1, h2, h3, p, .signal-label, .signal-fact, .draft-tag').forEach((el) => {
            const r = el.getBoundingClientRect();
            const name = (el.textContent ?? '').trim().slice(0, 30);
            if (r.width === 0 || r.height === 0) return;
            if (r.left < -0.5 || r.right > vw + 0.5) out.push(`${name}: outside the window (${Math.round(r.left)}..${Math.round(r.right)} of ${vw})`);
            if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') out.push(`${name}: text wider than its box`);
            if (el.matches('a, button') && (r.height < 43.5 || r.width < 43.5)) out.push(`${name}: target ${Math.round(r.width)}x${Math.round(r.height)} under 44px`);
          });
          return out;
        });
        expect(problems, state).toEqual([]);
      };
      await check('idle');
      await stageButton(page, 'Evaluation').click();
      await check('Evaluation picked');
      await stageButton(page, 'Users').click();
      await check('Users picked');
    });
  }
});

test.describe('Work page keeps its own hero', () => {
  test('shows no Signal path and still lists all 16 projects', async ({ page }) => {
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.signal-stage')).toHaveCount(0);
    await expect(page.getByText('Open to roles')).toBeVisible();
    await expect(projectRows(page)).toHaveCount(16);
  });
});
