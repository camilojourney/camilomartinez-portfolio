import { test, expect, type Locator, type Page } from '@playwright/test';
import { startChartFixture } from '../fixtures/charts/server';

// Synthetic data from e2e/fixtures/charts/fitness.ts: ten weeks from Dec 1, 2025 to Feb 8, 2026 for the weekly
// chart, 140 paired days for the outcome charts, and one hard-easy against two hard-hard sequences.
test.describe('Fitness dashboard charts', () => {
  let fixture: Awaited<ReturnType<typeof startChartFixture>>;

  test.beforeAll(async ({ request }) => { fixture = await startChartFixture(request); });
  test.afterAll(async () => { await fixture?.close(); });

  const open = async (page: Page, name: string) => {
    await page.goto(fixture.url);
    const region = page.getByRole('region', { name, exact: true });
    await region.scrollIntoViewIfNeeded();
    return region;
  };

  /** How many pixels of a canvas carry ink. */
  const painted = (canvas: Locator) => canvas.evaluate((node: HTMLCanvasElement) => {
    const pixels = node.getContext('2d')!.getImageData(0, 0, node.width, node.height).data;
    let count = 0;
    for (let index = 3; index < pixels.length; index += 4) if (pixels[index]) count++;
    return count;
  });

  test('the weekly chart opens on the latest week and reads any week by keyboard, including next week', async ({ page }) => {
    const weekly = await open(page, 'Weekly pace');
    const chart = weekly.getByRole('img', { name: /^Weekly average strain against the recent recorded range, all recorded weeks/ });
    const readout = weekly.locator('.fd-weekly-readout');
    await expect.poll(() => painted(chart)).toBeGreaterThan(1000);
    // The last four full weeks before it were 12, 9, 9 and 9.
    await expect(readout).toContainText('Week of Feb 2, 2026');
    await expect(readout).toContainText('7/7 recorded days');
    await expect(readout).toContainText('Mean 13.0');
    await expect(readout).toContainText('Above recent range 9.0-12.0 (mean 9.8, 4 weeks)');

    await chart.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(readout).toContainText('Week of Jan 26, 2026');
    await expect(readout).toContainText('Within recent range 9.0-12.0 (mean 10.0, 4 weeks)');
    await page.keyboard.press('End');
    await expect(readout).toContainText('Next week (week of Feb 9, 2026)');
    await expect(readout).toContainText('Suggested range 9.0-13.0');
    await expect(readout).toContainText('Your recent pace, not a health target');
    await page.keyboard.press('Home');
    await expect(readout).toContainText('Week of Dec 1, 2025');
    await expect(readout).toContainText('No recent range yet');

    const cells = weekly.locator('.fd-weekly-stat');
    await expect(cells.locator('dt')).toContainText(['Last 10 Weeks', 'Above Recent Range', 'Average Strain', 'Next week: suggested range']);
    await expect(cells.locator('dd:first-of-type')).toHaveText(['8 of 10', '2 of 10', '9.9', '9.0-13.0']);
  });

  test('the year buttons narrow the weekly chart and a thin week shows an estimate, never a status', async ({ page }) => {
    const weekly = await open(page, 'Weekly pace');
    const readout = weekly.locator('.fd-weekly-readout');
    await expect(weekly.getByRole('button', { name: 'Both years', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await weekly.getByRole('button', { name: '2025', exact: true }).click();
    await expect(weekly.getByRole('button', { name: '2025', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(weekly.getByRole('img', { name: /^Weekly average strain against the recent recorded range, 2025/ })).toBeVisible();
    // 2025 ends on the week of Dec 29, which has one recorded day: the estimate is the mean of 9, 10 and 12.
    await expect(readout).toContainText('Week of Dec 29, 2025');
    await expect(readout).toContainText('1/7 recorded days');
    await expect(readout).toContainText('Gap (insufficient data)');
    await expect(readout).toContainText('Estimate 10.3 = average of the previous 3 qualifying weeks');
    await expect(readout).toContainText('Estimate only, no status');
    // The average follows the year in view (8, 9, 10 and 12); the latest weeks and next week do not.
    const cells = weekly.locator('.fd-weekly-stat');
    await expect(cells.nth(2)).toContainText('2025 qualifying weeks: 9.8');
    await expect(cells.locator('dd:first-of-type')).toHaveText(['8 of 10', '2 of 10', '9.9', '9.0-13.0']);
  });

  test('the small i opens its note over the page, and Escape or a press elsewhere closes it', async ({ page }) => {
    const weekly = await open(page, 'Weekly pace');
    const dot = weekly.getByRole('button', { name: "How next week's suggested range is calculated", exact: true });
    const note = weekly.getByRole('tooltip').filter({ hasText: "Next week's range is the lowest to highest of your last four full weeks" });
    const place = () => weekly.locator('.fd-weekly-stats').evaluate(node => {
      const box = node.getBoundingClientRect();
      return [box.left + scrollX, box.top + scrollY, box.width, box.height];
    });
    const before = await place();
    await expect(note).toBeHidden();

    await dot.click();
    await expect(note).toBeVisible();
    // The note mentions the 12 reference only while that line is shown.
    await expect(note).not.toContainText('The dashed line marks 12');
    await expect(dot).toHaveAttribute('aria-expanded', 'true');
    expect(await place()).toEqual(before);
    const inside = await note.evaluate(node => {
      const box = node.getBoundingClientRect();
      return box.left >= 0 && box.right <= document.documentElement.clientWidth;
    });
    expect(inside).toBe(true);
    await page.keyboard.press('Escape');
    await expect(note).toBeHidden();

    await dot.click();
    await expect(note).toBeVisible();
    await weekly.getByRole('heading', { name: 'Weekly Average Strain vs. Recent Pace', exact: true }).click();
    await expect(note).toBeHidden();

    await weekly.getByRole('button', { name: 'Show 12 personal reference', exact: true }).click();
    await dot.click();
    await expect(note).toContainText('The dashed line marks 12, your personal reference.');
    await expect(dot).toHaveAccessibleDescription(/^Next week's range is the lowest to highest of your last four full weeks/);

    const estimate = weekly.getByRole('button', { name: 'How gap estimates are calculated', exact: true });
    await estimate.click();
    await expect(weekly.getByRole('tooltip').filter({ hasText: 'It is an estimate only: it never sets the band or earns a flag.' })).toBeVisible();
    await expect(note).toBeHidden();
  });

  test('the outcome tabs, the day and week switch and the sleep measure each redraw the fit', async ({ page }) => {
    const outcomes = await open(page, 'Strain outcomes');
    const fit = outcomes.locator('.fd-live-stats');
    await expect(outcomes.getByRole('tab', { name: 'Recovery', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(outcomes.getByRole('heading', { name: 'Strain vs. Recovery', exact: true })).toBeVisible();
    await expect(fit).toContainText('Live fit: Pearson r = -1.00 (unitless) · 140 points');
    await expect(fit).toContainText('Exploratory 7-day fixed-block shuffle: p = 0.001 (140 tested');
    const dots = outcomes.locator('.fd-live-frame circle');
    await expect(dots).toHaveCount(140);
    // Recovery is colored by its fixed zones: strain 4 leaves it at 76% (high), strain 19 at 38.5% (middle).
    expect(await dots.evaluateAll(nodes => [...new Set(nodes.map(node => node.getAttribute('data-group')))].sort())).toEqual(['1', '2']);
    // The dashed trend runs from strain 4 at 76% to strain 19 at 38.5%, in the chart's own 600 x 500 units.
    const trend = outcomes.locator('.fd-live-frame line[stroke-dasharray]');
    expect(await trend.evaluate(node => ['x1', 'y1', 'x2', 'y2'].map(name => Number(node.getAttribute(name))))).toEqual([155.2, 136, 512.4, 286]);

    await outcomes.getByLabel('Week', { exact: true }).check();
    // Twenty weeks make five blocks of four, short of the eight a shuffle test needs.
    await expect(fit).toContainText('· 20 points');
    await expect(dots).toHaveCount(20);
    await expect(fit).toContainText('Not enough complete blocks for a live block shuffle.');
    await expect(outcomes.getByText('1 dot = 1 Monday-start week average', { exact: false })).toBeVisible();

    // The arrow keys walk the tabs and take the focus with them.
    await outcomes.getByRole('tab', { name: 'Recovery', exact: true }).focus();
    const next = await outcomes.getByRole('tablist').getAttribute('aria-orientation') === 'vertical' ? 'ArrowDown' : 'ArrowRight';
    await page.keyboard.press(next);
    await expect(outcomes.getByRole('tab', { name: 'HRV', exact: true })).toBeFocused();
    await expect(outcomes.getByRole('heading', { name: 'Strain vs. HRV', exact: true })).toBeVisible();
    await expect(outcomes.getByLabel('Week', { exact: true })).toBeChecked();

    await outcomes.getByRole('tab', { name: 'Sleep', exact: true }).click();
    await expect(outcomes.getByRole('img', { name: 'Sleep score (%) by strain', exact: true })).toBeVisible();
    await outcomes.getByLabel('REM', { exact: true }).check();
    await expect(outcomes.getByRole('img', { name: 'REM (minutes) by strain', exact: true })).toBeVisible();

    await outcomes.getByRole('tab', { name: 'Conclusions', exact: true }).click();
    await expect(outcomes.getByRole('heading', { name: 'Conclusions from Recovery, HRV, and Sleep', exact: true })).toBeVisible();
    await expect(outcomes.getByRole('group', { name: 'Group by' })).toHaveCount(0);
    await expect(outcomes.locator('.fd-conclusions-kicker')).toHaveText(['Recovery', 'HRV', 'Sleep', 'Bedtime']);
    // The written findings are whatever the page was given: a bold opening, then the rest of the sentence.
    await expect(outcomes.locator('.fd-conclusions-body').first()).toHaveText('Sample recovery falls with strain. Each point of strain takes 2.5 points off the next morning in this sample.');
    await expect(outcomes.locator('.fd-conclusions-body strong').first()).toHaveText('Sample recovery falls with strain.');
    await expect(outcomes.locator('.fd-conclusions-takeaway')).toHaveText('Bottom line: In this sample only recovery and HRV answer to strain.');
    const row = outcomes.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Recovery (%)', exact: true }) });
    await expect(row.getByRole('cell')).toHaveText(['r = -1.00 · p < 0.002 (n=140)', 'r = -1.00 · n/a (n=20)']);
  });

  test('the strain bands and the hard-day comparison name every mark and answer a press', async ({ page }) => {
    const bands = await open(page, 'Strain bands');
    const chart = bands.getByRole('img', { name: 'Next-morning recovery by the strain of the day before, with 95 percent intervals', exact: true });
    await expect(chart.locator('title')).toHaveCount(8);
    // Recovery falls 2.5 points per point of strain, so the 4-6 band (strain 4 and 5) averages 74.8%.
    await expect(chart.locator('title').first()).toHaveText(/^Strain 4-6: 74\.8% \(95% interval \d+-\d+%\), 18 days$/);
    await expect(chart.getByText('no measurable cost', { exact: true })).toBeVisible();
    await expect(chart.getByText(/^your average \d+%$/)).toBeVisible();

    const spacing = page.getByRole('region', { name: 'Hard-day spacing', exact: true });
    await spacing.scrollIntoViewIfNeeded();
    await expect(spacing.getByText('Hard -> Easy (n = 1, unadjusted mean +/- 1.96 SE)', { exact: true })).toBeVisible();
    await expect(spacing.getByText('Hard -> Hard (n = 2, unadjusted mean +/- 1.96 SE)', { exact: true })).toBeVisible();
    const readout = spacing.locator('.vitals-readout');
    await expect(readout).toHaveText('Hover or tap any group mean node or individual sequence dot to inspect pre, day-1, and day-2 readings.');
    const hrv = spacing.getByRole('img', { name: /^HRV trajectories across pre-event/ });
    // The two hard-hard sequences woke at 62 and 64 before the first day: mean 63, half-width 1.96.
    await hrv.locator('circle.svg-dot-danger').first().click();
    await expect(readout).toHaveText('Hard -> Hard (n = 2) · Pre-event: unadjusted mean 63.0 ms (+/- 2.0 ms, 95% mean SE interval)');
    // The first hard-hard sequence, read at its last morning, where it sits clear of the group mean.
    await hrv.locator('circle.svg-dot-danger-soft').nth(2).click();
    await expect(readout).toHaveText('Wake 2025-02-03 · Hard -> Hard · D1 strain 19.0, D2 strain 19.0 · HRV 62 -> 54 -> 44 ms · RHR 50 -> 50 -> 50 bpm');
  });

  for (const theme of ['light', 'dark']) {
    test(`${theme} fitness charts fit a phone without pushing the page sideways`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(fixture.url);
      await page.evaluate(theme => document.documentElement.setAttribute('data-theme', theme), theme);
      for (const name of ['Heatmap', 'Weekly pace', 'Strain outcomes', 'Strain bands', 'Hard-day spacing', 'Training']) {
        const region = page.getByRole('region', { name, exact: true });
        await region.scrollIntoViewIfNeeded();
        // Wide charts scroll inside their own frame; the section itself never grows past the screen.
        expect(await region.evaluate(node => node.scrollWidth - node.clientWidth), name).toBeLessThanOrEqual(1);
      }
      const weekly = page.getByRole('region', { name: 'Weekly pace', exact: true });
      // On a phone the four weekly figures stack, and the weekly chart scrolls under a pinned scale.
      const tops = await weekly.locator('.fd-weekly-stat').evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().top)));
      expect(new Set(tops).size).toBe(4);
      await weekly.screenshot({ path: `test-results/fitness-weekly-${theme}-mobile.png`, animations: 'disabled' });
    });
  }
});
