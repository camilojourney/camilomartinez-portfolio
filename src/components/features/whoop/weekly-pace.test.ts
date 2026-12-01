import { describe, expect, it } from 'vitest';
import {
    nextWeekReadout, paceSummary, paceYears, weeklyPace, weeklyStrainHistory, weekReadout, weekYear, wrapReadout,
    type WeeklyStrainHistory,
} from './weekly-pace';

type Spec = [days: number, mean: number | null];
const Q = (mean: number): Spec => [7, mean];
const P = (mean: number): Spec => [4, mean];
const G: Spec = [1, null];
const Z: Spec = [0, null];

/** Consecutive Monday weeks from 2025-01-06. Without `asOf` every week counts as finished. */
function history(spec: Spec[], asOf = '2030-01-01'): WeeklyStrainHistory {
    return {
        asOf,
        weeks: spec.map(([measuredDays, meanStrain], index) => ({
            weekStart: new Date(Date.UTC(2025, 0, 6 + index * 7)).toISOString().slice(0, 10), measuredDays, meanStrain,
        })),
    };
}
const weeksOf = (spec: Spec[], asOf?: string) => weeklyPace(history(spec, asOf)).weeks;

describe('weekly strain history', () => {
    it('averages by day first, leaves out zeros and impossible readings, and keeps empty weeks in the line', () => {
        const result = weeklyStrainHistory([
            ['2025-01-06', 8], ['2025-01-06', 12], ['2025-01-07', 0], ['2025-01-08', 22], ['2025-01-08', 6], ['2025-01-09', 9],
            ['not-a-date', 9], ['2025-01-21', 14], ['2025-01-22', 10],
        ]);
        expect(result).toEqual({
            asOf: '2025-01-22',
            weeks: [
                // Monday counts once at its mean of 10; with Wednesday and Thursday that is three days.
                { weekStart: '2025-01-06', measuredDays: 3, meanStrain: (10 + 6 + 9) / 3 },
                { weekStart: '2025-01-13', measuredDays: 0, meanStrain: null },
                { weekStart: '2025-01-20', measuredDays: 2, meanStrain: null },
            ],
        });
        expect(weeklyStrainHistory([['2025-01-07', 0]])).toBeNull();
    });
});

describe('weekly pace', () => {
    it('starts at the first recorded week and needs three qualifying weeks before a range exists', () => {
        const weeks = weeksOf([Z, Z, Q(8), Q(9), Q(10), Q(11), Q(9.5)]);
        expect(weeks.map(week => Boolean(week.band))).toEqual([false, false, false, true, true]);
        expect(weeks[3]).toMatchObject({ status: 'above', band: { n: 3, min: 8, max: 10, carried: false } });
        expect(weeks[4]).toMatchObject({ status: 'within', band: { n: 4, min: 8, max: 11, avg: 9.5 } });
    });

    it('treats a week on the edge of the range as within it, and flags only strictly outside', () => {
        const weeks = weeksOf([Q(8), Q(9), Q(10), Q(10), Q(8), Q(7)]);
        expect(weeks.slice(3).map(week => week.status)).toEqual(['within', 'within', 'below']);
    });

    it('carries the range across a short interruption without letting thin weeks set it or earn a flag', () => {
        const weeks = weeksOf([Q(8), Q(9), Q(10), Q(9), G, P(15), Q(12)]);
        expect(weeks[4]).toMatchObject({ kind: 'gap', mean: null, status: null, estimate: (9 + 10 + 9) / 3, band: { carried: true } });
        expect(weeks[5]).toMatchObject({ kind: 'partial', mean: 15, status: null, estimate: null, band: { carried: true } });
        // The partial 15 never entered the reference, so 12 is above a range that still tops out at 10.
        expect(weeks[6]).toMatchObject({ status: 'above', band: { carried: false, max: 10 } });
    });

    it('resets on the third thin week in a row and waits for three new qualifying weeks', () => {
        const weeks = weeksOf([Q(8), Q(9), Q(10), Q(9), G, G, G, Q(9), Q(9), Q(9), Q(20)]);
        expect(weeks.slice(4, 10).map(week => Boolean(week.band))).toEqual([true, true, false, false, false, false]);
        expect(weeks[6]!.estimate).toBeNull();
        expect(weeks[10]).toMatchObject({ status: 'above', band: { n: 3 } });
    });

    it('drops references older than six weeks', () => {
        const weeks = weeksOf([Q(8), Q(9), Q(10), G, G, Q(9), P(9), G, Q(9)]);
        expect(weeks[5]!.band?.n).toBe(3);
        // Week 8 looks back over weeks 2-7, where only two qualifying weeks remain.
        expect(weeks[8]!.band).toBeNull();
    });

    it('never chains estimates or reads a mean from a week with 0-2 days', () => {
        const weeks = weeksOf([Q(8), Q(8), Q(8), [2, 14], G, Q(8)]);
        expect(weeks[3]).toMatchObject({ mean: null, estimate: 8 });
        expect(weeks[4]!.estimate).toBe(8);
        expect(weeks[5]!.band?.max).toBe(8);
    });

    it('ends at the latest recorded day and marks a running week as open', () => {
        const weeks = weeksOf([Q(8), Q(9), [3, 9], Z, Z], '2025-01-22');
        expect(weeks).toHaveLength(3);
        expect(weeks[2]).toMatchObject({ open: true, kind: 'partial' });
        expect(weeksOf([Q(8), Q(9)], '2025-01-19')[1]!.open).toBe(false);
        expect(weeklyPace(null)).toEqual({ weeks: [], next: null });
        expect(weeksOf([Z, Z])).toEqual([]);
    });
});

describe('next week suggested range', () => {
    const next = (spec: Spec[], asOf: string) => weeklyPace(history(spec, asOf)).next;

    it('is the lowest to highest of the last four full weeks, one week after the latest', () => {
        expect(next([Q(8), Q(9), Q(10), Q(11), Q(12)], '2025-02-09')).toEqual({ start: '2025-02-10', min: 9, max: 12, avg: 10.5, n: 4 });
    });

    it('leaves the running week out until it is complete', () => {
        expect(next([Q(8), Q(9), Q(10), Q(11), [5, 20]], '2025-02-07')).toMatchObject({ min: 8, max: 11, n: 4 });
    });

    it('is withheld below three full weeks in the last six, and survives a two-week gap', () => {
        expect(next([Q(8), Q(9), G, G, G, Q(9)], '2025-02-16')).toBeNull();
        expect(next([Q(8), Q(9), Q(10), G, G, Q(9), P(9), G], '2025-03-02')).toBeNull();
        expect(next([Q(8), Q(9), Q(10), Q(7), G, G], '2025-02-16')).toMatchObject({ min: 7, max: 10, n: 4 });
    });
});

describe('weekly pace wording', () => {
    const pace = weeklyPace(history([Q(8), Q(9), Q(10), Q(12), G, P(15), [5, 9.26]], '2025-02-21'));

    it('reads out a qualifying, a partial, a gap and next week', () => {
        expect(weekReadout(pace.weeks[3]!)).toEqual([
            ['Week of Jan 27, 2025', '7/7 recorded days', 'Qualifying'],
            ['Mean 12.0', 'Above recent range 8.0-10.0 (mean 9.0, 3 weeks)'],
        ]);
        expect(weekReadout(pace.weeks[0]!)[1]).toEqual(['Mean 8.0', 'No recent range yet: it needs 3 qualifying weeks in the previous 6']);
        expect(weekReadout(pace.weeks[5]!)).toEqual([
            ['Week of Feb 10, 2025', '4/7 recorded days', 'Partial'],
            ['Mean of recorded days 15.0', 'Not a full-week estimate', 'No status for partial weeks', 'Carried recent range 8.0-12.0 (mean 9.8, 4 weeks)'],
        ]);
        expect(weekReadout(pace.weeks[4]!)).toEqual([
            ['Week of Feb 3, 2025', '1/7 recorded days', 'Gap (insufficient data)'],
            ['Estimate 10.3 = average of the previous 3 qualifying weeks', 'Estimate only, no status', 'Carried recent range 8.0-12.0 (mean 9.8, 4 weeks)'],
        ]);
        expect(weekReadout(pace.weeks[6]!)[0][0]).toBe('Week of Feb 17, 2025 (so far)');
        expect(nextWeekReadout(pace.next!)).toEqual([
            // The six weeks before it hold three full weeks (9, 10, 12); the running week does not count yet.
            ['Next week (week of Feb 24, 2025)', 'Suggested range 9.0-12.0'],
            ['Average 10.3 across your last 3 full weeks', 'Your recent pace, not a health target'],
        ]);
    });

    it('summarises the latest weeks, the weeks in view, and next week', () => {
        expect(paceSummary(pace, pace.weeks, 'all')).toEqual([
            { label: 'Last 7 Weeks', value: '5 of 7', note: 'Qualifying (5+ days)' },
            { label: 'Above Recent Range', value: '1 of 7', note: 'Qualifying weeks, last 7' },
            { label: 'Average Strain', value: '9.7', note: 'All qualifying weeks: 9.7' },
            { label: 'Next week: suggested range', value: '9.0-12.0', note: 'Average 10.3 of your last 3 full weeks' },
        ]);
        expect(paceSummary(pace, pace.weeks.slice(0, 2), '2025')[2]!.note).toBe('2025 qualifying weeks: 8.5');
        const thin = weeklyPace(history([Q(8), G]));
        expect(paceSummary(thin, thin.weeks, 'all')[3]).toEqual({ label: 'Next week: suggested range', value: 'Not enough recent weeks', note: 'Needs 3 full weeks in the last 6' });
    });

    it('breaks the readout between parts first and inside a part only when it is too long', () => {
        const fits = (limit: number) => (text: string) => text.length <= limit;
        const rows = [['Week of Jan 6', '7/7 recorded days'], ['Mean 8.0', 'Within recent range of the weeks before']];
        expect(wrapReadout(rows, fits(80))).toEqual([
            { text: 'Week of Jan 6 \u00b7 7/7 recorded days', row: 0 },
            { text: 'Mean 8.0 \u00b7 Within recent range of the weeks before', row: 1 },
        ]);
        expect(wrapReadout(rows, fits(20)).map(line => line.text)).toEqual([
            'Week of Jan 6', '7/7 recorded days', 'Mean 8.0', 'Within recent range', 'of the weeks before',
        ]);
    });
});

describe('weeks by year', () => {
    it('counts the first week of tracking with the year most of it falls in', () => {
        const pace = weeklyPace({
            asOf: '2026-01-11',
            weeks: ['2024-12-30', '2025-12-22', '2025-12-29', '2026-01-05'].map(weekStart => ({ weekStart, measuredDays: 7, meanStrain: 9 })),
        });
        expect(pace.weeks.map(week => weekYear(pace.weeks, week))).toEqual([2025, 2025, 2025, 2026]);
        expect(paceYears(pace.weeks)).toEqual([2025, 2026]);
    });
});
