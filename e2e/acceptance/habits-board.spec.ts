import { test, expect, type Page } from '@playwright/test';
import { startChartFixture } from '../fixtures/charts/server';

// Synthetic weeks from e2e/fixtures/charts/main.tsx, read on 2026-12-02: the last ended week is Nov 22-28,
// and the six months before the last four weeks are 24 steady weeks from May 17 to Oct 25.
test.describe('Habits board', () => {
  let fixture: Awaited<ReturnType<typeof startChartFixture>>;

  test.beforeAll(async ({ request }) => { fixture = await startChartFixture(request); });
  test.afterAll(async () => { await fixture?.close(); });

  const open = async (page: Page) => {
    await page.goto(fixture.url);
    const board = page.getByRole('region', { name: 'Habits board', exact: true });
    await expect(board.getByRole('heading', { name: 'Past Week Summary', exact: true })).toBeVisible();
    return board;
  };

  test('sets last week beside its change from the six months before, and shows no change where there is no value', async ({ page }) => {
    const board = await open(page);
    const cells = board.locator('.hb-kpi-cell');
    await expect(cells.getByRole('heading')).toHaveText(['Sleep', 'Meditation', 'Workout', 'Training', 'Wake']);
    await expect(cells.locator('.hb-kpi-val')).toHaveText(['±45 min', '0 sessions', 'N/A', '4 days', '±30 min']);
    // Sleep 45 min against 30, meditation 0 against 1.0, training 4 days against 2.0, wake 30 min against 60.
    await expect(cells.locator('.hb-kpi-delta-num')).toHaveText(['+15 min', '-1.0', '+2.0 d', '-30 min']);
    await expect(cells.nth(2).getByText('vs 6m')).toHaveCount(0);
    await expect(cells.nth(2)).toContainText('≤1 workout');
    await expect(board.getByText('This week vs the prior 6-month baseline (6m): the May-Oct weekly average.')).toBeVisible();
  });

  test('the year buttons switch the charts and the ledger together and leave last week alone', async ({ page }) => {
    const board = await open(page);
    await expect(board.getByRole('button', { name: '2026', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(board.getByRole('heading', { name: 'Weekly Progress Tracker - 2026', exact: true })).toBeVisible();
    await expect(board.getByRole('img', { name: /^Line chart of weekly logged training days across 48 weeks of 2026/ })).toBeVisible();

    await board.getByRole('button', { name: '2025', exact: true }).click();
    await expect(board.getByRole('button', { name: '2025', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(board.getByText('Controls weekly charts & yearly ledger · 2025 (13 weeks)', { exact: true })).toBeVisible();
    await expect(board.getByRole('heading', { name: '2025 Year Summary', exact: true })).toBeVisible();
    await expect(board.getByRole('img', { name: /^Line chart of weekly logged training days across 13 weeks of 2025/ })).toBeVisible();
    await expect(board.getByRole('row', { name: /^Year Average/ })).toHaveText('Year Average(13 weeks)±60 min2±60 min3 days±90 min');
    await expect(board.getByRole('heading', { name: 'Five tracked habits (Nov 22-28)', exact: true })).toBeVisible();
  });

  test('the plus opens the chart notes over the page, and Escape, a press elsewhere or the other toggle closes them', async ({ page }) => {
    const board = await open(page);
    const plus = board.locator('summary').filter({ hasText: 'More information' });
    const notes = board.getByText('Bars (sleep, workout, wake):');
    // Where the first chart card sits on the page, whatever the scroll position.
    const card = board.getByRole('article', { name: 'Sleep Consistency', exact: true });
    const place = () => card.evaluate(node => {
      const box = node.getBoundingClientRect();
      return [box.left + scrollX, box.top + scrollY, box.width, box.height];
    });
    await expect(notes).toBeHidden();
    const before = await place();

    await plus.click();
    await expect(notes).toBeVisible();
    await expect(board.getByText('Lines (meditation, training):')).toBeVisible();
    expect(await place()).toEqual(before);

    await page.keyboard.press('Escape');
    await expect(notes).toBeHidden();

    await plus.click();
    await expect(notes).toBeVisible();
    await board.getByRole('heading', { name: 'Past Week Summary', exact: true }).click();
    await expect(notes).toBeHidden();

    await plus.click();
    await board.locator('summary').filter({ hasText: 'About chart labels' }).click();
    await expect(notes).toBeHidden();
    await expect(board.getByText('Descriptive summary:', { exact: true })).toBeVisible();
    expect(await place()).toEqual(before);
  });

  test('pointing at a week shows that week and its value', async ({ page }) => {
    const board = await open(page);
    const chart = board.getByRole('img', { name: /^Line chart of weekly logged training days/ });
    await chart.scrollIntoViewIfNeeded();
    const box = (await chart.boundingBox())!;
    // The newest week sits at the right end of the plot: the running week of Nov 29, with one day logged.
    await page.mouse.move(box.x + box.width * (1040 / 1070), box.y + box.height / 2);
    const card = board.getByRole('article', { name: 'Training Days per Week', exact: true });
    await expect(card.getByText('Week of Nov 29, 2026', { exact: true })).toBeVisible();
    await expect(card.getByText('Training Days: 1', { exact: true })).toBeVisible();
    await page.mouse.move(box.x + box.width / 2, box.y - 40);
    await expect(card.getByText('Week of Nov 29, 2026', { exact: true })).toHaveCount(0);
  });

  test('the monthly breakdown opens, lists each month with its weeks, and says how to close it', async ({ page }) => {
    const board = await open(page);
    const months = board.getByRole('region', { name: 'Monthly 2026 averages and year totals table', exact: true });
    await expect(months).toBeHidden();
    await board.getByText('Show monthly breakdown', { exact: true }).click();
    await expect(board.getByText('Hide monthly breakdown', { exact: true })).toBeVisible();
    await expect(board.getByText('Show monthly breakdown', { exact: true })).toBeHidden();
    await expect(months.getByRole('rowheader')).toHaveText([
      'Jan(4w)', 'Feb(4w)', 'Mar(5w)', 'Apr(4w)', 'May(5w)', 'Jun(4w)', 'Jul(4w)', 'Aug(5w)', 'Sep(4w)', 'Oct(4w)', 'Nov(5w)', 'Year Total',
    ]);
    // 46 steady weeks of 2 days and 1 session, then 4 days and none, then 1 day and none.
    await expect(months.getByRole('row', { name: /^Year Total/ })).toHaveText('Year Total-46 sessions-97 days-');
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test('the page does not scroll sideways, each chart scrolls inside its card, and the change sits under the value', async ({ page }) => {
      const board = await open(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      const scroller = board.getByRole('region', { name: 'Sleep Consistency chart, scrollable on narrow screens', exact: true });
      expect(await scroller.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
      const cell = board.locator('.hb-kpi-cell').first();
      const value = (await cell.locator('.hb-kpi-val').boundingBox())!;
      const delta = (await cell.locator('.hb-kpi-delta').boundingBox())!;
      expect(delta.y).toBeGreaterThanOrEqual(value.y + value.height);
    });

    test('tapping a week keeps its value up', async ({ page }) => {
      const board = await open(page);
      const chart = board.getByRole('img', { name: /^Bar chart of weekly bedtime spread/ });
      await chart.scrollIntoViewIfNeeded();
      const box = (await chart.boundingBox())!;
      await page.touchscreen.tap(box.x + 120, box.y + box.height / 2);
      const card = board.getByRole('article', { name: 'Sleep Consistency', exact: true });
      await expect(card.getByText(/^Week of /)).toBeVisible();
      await expect(card.getByText('Std Dev: ±30 min', { exact: true })).toBeVisible();
    });
  });
});
