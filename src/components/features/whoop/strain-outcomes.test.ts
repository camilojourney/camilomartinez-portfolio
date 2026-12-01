import { describe, expect, it } from 'vitest';
import { analyzeOutcomes, fitLines, fitSummary, hasOutcomePoints, isNotable, outcomeGroup, outcomePoints, recoveryByStrainBand, shortFit, type OutcomePoint, trendSpan } from './strain-outcomes';
import type { ComparisonSeries } from './weekly-recovery';

const day = (date: string, strain: number, value: number) => ({ week: date, days: 1, strainSum: strain, value });
const dates = (count: number) => Array.from({ length: count }, (_, index) => new Date(Date.UTC(2025, 0, 6 + index)).toISOString().slice(0, 10));
const empty: ComparisonSeries = { day: [], week: [] };

describe('outcome points', () => {
    it('plots a week at its mean daily strain, in time order, and drops unusable rows', () => {
        expect(outcomePoints([
            { week: '2025-01-13', days: 4, strainSum: 40, value: 70 },
            day('2025-01-06', 8, 60), day('2025-01-07', 0, 60), day('2025-01-08', 22, 60), day('2025-01-09', 9, -1),
        ])).toEqual([{ date: '2025-01-06', x: 8, value: 60 }, { date: '2025-01-13', x: 10, value: 70 }]);
    });
});

describe('outcome analysis', () => {
    // 140 days: recovery falls as strain rises, HRV is flat, sleep and REM are unrelated to strain.
    const strains = dates(140).map((date, index) => [date, 4 + (index * 5) % 15] as const);
    const series = (value: (strain: number, index: number) => number): ComparisonSeries => ({
        day: strains.map(([date, strain], index) => day(date, strain, value(strain, index))),
        week: [{ week: '2025-01-06', days: 7, strainSum: 70, value: 50 }, { week: '2025-01-13', days: 7, strainSum: 84, value: 40 }],
    });
    const analysis = analyzeOutcomes({
        recovery: series(strain => 100 - 3 * strain), hrv: series(() => 62), sleep: series((_, index) => 60 + index % 7), rem: series((_, index) => 150 + (index * 11) % 40),
    });

    it('fits and tests each outcome by day and by week', () => {
        expect(analysis.recovery.day.fit!.r).toBeCloseTo(-1);
        expect(analysis.recovery.day.test).toMatchObject({ tested: 140 });
        expect(isNotable(analysis.recovery.day)).toBe(true);
        expect(fitSummary(analysis.recovery.day)).toBe('r = -1.00 · p < 0.002 (n=140)');
        // Two weeks are too few for a shuffle test; a flat outcome has no trend at all.
        expect(fitSummary(analysis.recovery.week)).toBe('r = -1.00 · n/a (n=2)');
        expect(shortFit(analysis.recovery.week)).toBe('r=-1.00');
        expect(fitSummary(analysis.hrv.day)).toBe('insufficient data');
        expect(shortFit(analysis.hrv.day)).toBe('n/a');
        expect(isNotable(analysis.hrv.day)).toBe(false);
    });

    it('scales percent outcomes to 100 and the others to the next 40, and sends points rounded', () => {
        expect(analysis.recovery.day.ceiling).toBe(100);
        expect(analysis.sleep.day.ceiling).toBe(100);
        expect(analysis.hrv.day.ceiling).toBe(80);
        expect(analysis.rem.day.ceiling).toBe(200);
        expect(analysis.recovery.week.points).toEqual([[10, 50], [12, 40]]);
    });

    it('colors recovery by its fixed zones and the other outcomes by thirds of their own values', () => {
        expect(analysis.recovery.day.cutoffs).toEqual([34, 67]);
        expect(analysis.sleep.day.cutoffs).toEqual([62, 64]);
        expect([33.9, 34, 66.9, 67].map(value => outcomeGroup(value, [34, 67]))).toEqual([0, 1, 1, 2]);
    });

    it('words the two lines under a chart', () => {
        expect(fitLines(analysis.recovery.day, 'day')).toEqual([
            'Live fit: Pearson r = -1.00 (unitless) · 140 points',
            'Exploratory 7-day fixed-block shuffle: p = 0.001 (140 tested; distinct from offline calendar-week study)',
        ]);
        // Two weeks give a line but too few blocks to shuffle; a flat outcome gives neither.
        expect(fitLines(analysis.recovery.week, 'week')).toEqual(['Live fit: Pearson r = -1.00 (unitless) · 2 points', 'Not enough complete blocks for a live block shuffle.']);
        expect(fitLines(analysis.hrv.day, 'day')).toEqual(['Insufficient variation to fit a linear trend.', 'Not enough complete blocks for a live block shuffle.']);
    });

    it('knows when there is nothing to show', () => {
        expect(hasOutcomePoints(analysis)).toBe(true);
        expect(hasOutcomePoints(analyzeOutcomes({ recovery: empty, hrv: empty, sleep: empty, rem: empty }))).toBe(false);
    });
});

describe('recovery by strain band', () => {
    const band = (strain: number, values: number[]): OutcomePoint[] => values.map((value, index) => ({ date: `d${strain}-${index}`, x: strain, value }));

    it('groups days into 2-point bands, with the mean and its 95% interval', () => {
        const days = [...band(4, Array(10).fill(70)), ...band(5.9, [60, 80]), ...band(12, [50, 50, 50, 50, 50, 60, 60, 60, 60, 60])];
        const result = recoveryByStrainBand(days)!;
        expect(result.bands.map(row => [row.from, row.days])).toEqual([[4, 12], [12, 10]]);
        expect(result.bands[1]!.mean).toBe(55);
        // Ten values five away from the mean: variance 250 / 9 over n = 10.
        const half = 1.96 * Math.sqrt(250 / 9 / 10);
        expect(result.bands[1]!.low).toBeCloseTo(55 - half);
        expect(result.bands[1]!.high).toBeCloseTo(55 + half);
        expect(result.average).toBeCloseTo((12 * 70 + 10 * 55) / 22);
    });

    it('leaves out a band with fewer than ten days and days outside 4-20, and returns nothing without a band', () => {
        const days = [...band(8, Array(9).fill(60)), ...band(3.9, Array(12).fill(60)), ...band(20, Array(12).fill(60))];
        expect(recoveryByStrainBand(days)).toBeNull();
        expect(recoveryByStrainBand([...days, ...band(9.9, [60])])!.bands.map(row => row.from)).toEqual([8]);
    });
});

describe('trend line inside the plot', () => {
    const line = (intercept: number, slope: number) => ({ intercept, slope, r: 0 });

    it('keeps the whole span when the line stays between zero and the top of the axis', () => {
        expect(trendSpan(line(80, -2), 4, 19, 100)).toEqual([4, 19]);
        expect(trendSpan(line(0, 5), 0, 20, 100)).toEqual([0, 20]);
    });

    it('stops where a falling line reaches zero and where a rising line reaches the top', () => {
        // 30 - 2x reaches 0 at strain 15; 60 + 4x reaches 100 at strain 10.
        expect(trendSpan(line(30, -2), 4, 19, 100)).toEqual([4, 15]);
        expect(trendSpan(line(60, 4), 4, 19, 100)).toEqual([4, 10]);
    });

    it('starts where a line enters the plot', () => {
        // 120 - 4x comes down to 100 at strain 5; -10 + 2x comes up to 0 at strain 5.
        expect(trendSpan(line(120, -4), 2, 18, 100)).toEqual([5, 18]);
        expect(trendSpan(line(-10, 2), 2, 18, 100)).toEqual([5, 18]);
    });

    it('draws nothing for a line that never enters the plot, and keeps a flat line inside it', () => {
        expect(trendSpan(line(150, 1), 4, 19, 100)).toBeNull();
        expect(trendSpan(line(-5, 0), 4, 19, 100)).toBeNull();
        expect(trendSpan(line(100, 0), 4, 19, 100)).toEqual([4, 19]);
    });
});
