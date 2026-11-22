import { test, expect, type Page } from '@playwright/test';

const hero = (page: Page) => page.locator('section[aria-labelledby="hero-heading"]');
const spheres = (page: Page) => page.getByTestId('entangled-bloch-spheres');
const projectRows = (page: Page) => page.locator('.row-list > article');

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  // The spheres are server-rendered, so wait for hydration before the first click: the wave only
  // moves once the script runs.
  const wave = hero(page).locator('path.entangled-wave');
  const drawn = await wave.getAttribute('d');
  expect(drawn).toMatch(/^M/);
  await expect(wave).not.toHaveAttribute('d', drawn!);
}

test.describe('Home hero with the entangled spheres', () => {
  test('shows the name, the lede, one draft line and the spheres, with all 16 projects below', async ({ page }) => {
    await open(page);
    await expect(hero(page).getByRole('heading', { name: 'Camilo Martinez', level: 1 })).toBeVisible();
    await expect(hero(page).getByText(/^Applied AI engineer in New York\./)).toBeVisible();
    await expect(hero(page).locator('.hero-problem')).toBeVisible();
    await expect(hero(page).getByTestId('entangled-bloch-spheres')).toBeVisible();
    await expect(projectRows(page)).toHaveCount(16);
  });

  test('reads top to bottom: claim, spheres, call to action, at desktop and phone widths', async ({ page }) => {
    for (const width of [1440, 390]) {
      await open(page, width);
      const [lede, problem, pair, email] = await Promise.all([
        hero(page).locator('.lede').boundingBox(),
        hero(page).locator('.hero-problem').boundingBox(),
        spheres(page).getByRole('button').boundingBox(),
        hero(page).getByRole('link', { name: 'Email me', exact: true }).boundingBox(),
      ]);
      expect(pair!.y, `spheres under the lede at ${width}`).toBeGreaterThanOrEqual(lede!.y + lede!.height);
      expect(pair!.y, `spheres under the draft line at ${width}`).toBeGreaterThanOrEqual(problem!.y + problem!.height);
      expect(email!.y, `call to action under the spheres at ${width}`).toBeGreaterThanOrEqual(pair!.y + pair!.height);
    }
  });

  test('shows the spheres once on the page: in the hero, not in Selected work', async ({ page }) => {
    await open(page);
    await expect(spheres(page)).toHaveCount(1);
    const selectedWork = page.locator('section[aria-labelledby="featured-heading"]');
    await expect(selectedWork.getByRole('heading', { name: 'Selected work', exact: true })).toBeVisible();
    await expect(selectedWork.getByText('Production systems, research to deployment', { exact: true })).toBeVisible();
    await expect(selectedWork.getByTestId('entangled-bloch-spheres')).toHaveCount(0);
    await expect(selectedWork.locator('.row-list > article')).toHaveCount(3);
  });

  test('has one main button, the roles email, beside LinkedIn and GitHub', async ({ page }) => {
    await open(page);
    const main = hero(page).locator('a.btn-primary');
    await expect(main).toHaveCount(1);
    await expect(main).toHaveText('Email me');
    await expect(main).toHaveAttribute('href', 'mailto:juancamilomabe@gmail.com?subject=AI%20Engineer%20Opportunity');
    for (const name of ['LinkedIn', 'GitHub']) {
      const link = hero(page).getByRole('link', { name });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('target', '_blank');
    }
  });

  test('has no stage picker and never filters the project list', async ({ page }) => {
    await open(page);
    // The only button in the hero is the spheres themselves: nothing to pick, press or clear.
    await expect(hero(page).getByRole('button')).toHaveCount(1);
    await expect(page.locator('[aria-pressed]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Clear filter' })).toHaveCount(0);
    await expect(page.getByText(/Showing \d+ of \d+ projects/)).toHaveCount(0);
    for (const stage of ['Research', 'Models', 'Pipelines', 'Agents', 'Evaluation', 'Users']) {
      await expect(hero(page).getByText(stage, { exact: true })).toHaveCount(0);
    }
    // Measuring the pair is the one interaction in the hero, and it leaves every project in place.
    await spheres(page).getByRole('button').click();
    await expect(spheres(page).getByRole('status')).toContainText('1 pair measured');
    await expect(projectRows(page)).toHaveCount(16);
    for (const heading of ['Selected work', 'More projects', 'Personal and research']) {
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }
  });

  test('carries exactly one draft tag, on the placeholder line', async ({ page }) => {
    await open(page);
    await expect(page.locator('.draft-tag')).toHaveCount(1);
    await expect(hero(page).locator('.hero-problem .draft-tag')).toHaveText('draft');
  });

  test('the wave between the spheres travels, and holds perfectly still under reduced motion', async ({ page }) => {
    await open(page);
    const wave = hero(page).locator('path.entangled-wave');
    const a = await wave.getAttribute('d');
    await page.waitForTimeout(300);
    expect(await wave.getAttribute('d')).not.toBe(a);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(200);
    const still = await wave.getAttribute('d');
    await page.waitForTimeout(900);
    expect(await wave.getAttribute('d')).toBe(still);
  });

  for (const width of [320, 390, 768, 899, 900, 1024, 1440]) {
    test(`no sideways scroll, clipped words or clipped buttons at ${width}px, light and dark, idle and after a measurement`, async ({ page }) => {
      await open(page, width);
      const check = async (state: string) => {
        const problems = await page.evaluate(() => {
          const out: string[] = [];
          const vw = document.documentElement.clientWidth;
          if (document.documentElement.scrollWidth > vw) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth} > ${vw}`);
          const root = document.querySelector('section[aria-labelledby="hero-heading"]');
          root?.querySelectorAll<HTMLElement>('a, button, h1, h2, h3, p, span, .draft-tag').forEach((el) => {
            const r = el.getBoundingClientRect();
            const name = (el.textContent ?? '').trim().slice(0, 30) || el.className;
            if (r.width === 0 || r.height === 0) return;
            if (r.left < -0.5 || r.right > vw + 0.5) out.push(`${name}: outside the window (${Math.round(r.left)}..${Math.round(r.right)} of ${vw})`);
            if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') out.push(`${name}: text wider than its box`);
            if (el.matches('a, button') && (r.height < 43.5 || r.width < 43.5)) out.push(`${name}: target ${Math.round(r.width)}x${Math.round(r.height)} under 44px`);
          });
          return out;
        });
        expect(problems, state).toEqual([]);
      };
      for (const theme of ['light', 'dark']) {
        await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
        await check(`${theme}, idle`);
      }
      // The tally line under the spheres is the longest text the hero can show.
      await spheres(page).getByRole('button').click();
      await expect(spheres(page).getByRole('status')).toContainText('1 pair measured');
      await check('after a measurement');
    });
  }
});

test.describe('Work page keeps its own hero', () => {
  test('shows no spheres or draft line and still lists all 16 projects', async ({ page }) => {
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');
    await expect(page.getByTestId('entangled-bloch-spheres')).toHaveCount(0);
    await expect(page.locator('.hero-problem, .draft-tag')).toHaveCount(0);
    await expect(page.getByText('Open to roles')).toBeVisible();
    await expect(hero(page).locator('a.btn-primary')).toHaveText('Email me');
    await expect(projectRows(page)).toHaveCount(16);
  });
});
