import { describe, expect, it } from 'vitest';
import {
    HABITS, average, byMonth, change, comparisonWindows, direction, formatChange, formatDay, formatLevel,
    formatPercent, formatWeekRange, lastCompletedWeekStart, monthSpan, total, yearAnchor, type Habit, type HabitKey,
} from './habit-stats';
import { habitWeek, habitWeeks } from './habit-fixtures';

const habit = (key: HabitKey): Habit => HABITS.find(h => h.key === key)!;
const starts = (weeks: { weekStart: string }[]) => weeks.map(week => week.weekStart);

describe('the habits the board shows', () => {
    it('lists sleep, meditation, workout, training, wake in that order', () => {
        expect(HABITS.map(h => h.key)).toEqual(['sleep', 'meditation', 'workout', 'training', 'wake']);
    });

    it('reads a spread in minutes and a count as stored', () => {
        const week = habitWeek('2026-11-22', {
            meditationCount: 2, trainingDays: 3, stdSleepStartHour: 1.5, stdWorkoutHour: 0.25, stdWakeHour: 2,
        });
        expect(HABITS.map(h => h.read(week))).toEqual([90, 2, 15, 3, 120]);
    });

    it('reads a missing spread as missing, never as zero', () => {
        expect(habit('workout').read(habitWeek('2026-11-22'))).toBeNull();
    });
});

describe('the last completed week', () => {
    it('is the week before the one today falls in', () => {
        expect(lastCompletedWeekStart(new Date('2026-12-02T12:00:00Z'))).toBe('2026-11-22');
    });

    it('still names the earlier week on the Saturday that ends a week', () => {
        expect(lastCompletedWeekStart(new Date('2026-11-28T23:59:59Z'))).toBe('2026-11-15');
    });

    it('moves on once Sunday starts', () => {
        expect(lastCompletedWeekStart(new Date('2026-11-29T00:00:00Z'))).toBe('2026-11-22');
    });

    it('reaches back into December at the start of January', () => {
        expect(lastCompletedWeekStart(new Date('2027-01-03T00:00:00Z'))).toBe('2026-12-27');
    });
});

describe('comparison windows', () => {
    // 30 weeks: 2026-05-03 is index 0, 2026-11-22 is index 29.
    const weeks = habitWeeks('2026-05-03', 30);

    it('takes the four weeks ending at the anchor and the 24 before them, with no overlap', () => {
        const { recent, baseline } = comparisonWindows(weeks, '2026-11-15');
        expect(starts(recent)).toEqual(['2026-10-25', '2026-11-01', '2026-11-08', '2026-11-15']);
        expect(baseline).toHaveLength(24);
        expect(baseline[0]!.weekStart).toBe('2026-05-10');
        expect(baseline[23]!.weekStart).toBe('2026-10-18');
    });

    it('leaves out the weeks after the anchor', () => {
        const { recent } = comparisonWindows(weeks, '2026-11-15');
        expect(starts(recent)).not.toContain('2026-11-22');
    });

    it('uses the recorded weeks when the anchor week itself was never stored', () => {
        const gap = weeks.filter(week => week.weekStart !== '2026-11-15');
        expect(starts(comparisonWindows(gap, '2026-11-15').recent)).toEqual(['2026-10-18', '2026-10-25', '2026-11-01', '2026-11-08']);
    });

    it('shortens the baseline when fewer than 24 weeks come before', () => {
        const { recent, baseline } = comparisonWindows(weeks, '2026-06-07');
        expect(starts(recent)).toEqual(['2026-05-17', '2026-05-24', '2026-05-31', '2026-06-07']);
        expect(starts(baseline)).toEqual(['2026-05-03', '2026-05-10']);
    });

    it('has no baseline when only the recent weeks exist', () => {
        expect(comparisonWindows(weeks.slice(0, 4), '2026-05-24')).toEqual({ recent: weeks.slice(0, 4), baseline: [] });
    });

    it('is empty when the anchor is before every week, and for no weeks at all', () => {
        expect(comparisonWindows(weeks, '2026-04-26')).toEqual({ recent: [], baseline: [] });
        expect(comparisonWindows([], '2026-11-15')).toEqual({ recent: [], baseline: [] });
    });

    it('conserves weeks: recent and baseline are one unbroken run ending at the anchor', () => {
        for (let size = 0; size <= 40; size += 1) {
            const run = habitWeeks('2026-01-04', size);
            for (const anchor of run) {
                const { recent, baseline } = comparisonWindows(run, anchor.weekStart);
                const end = run.indexOf(anchor) + 1;
                expect([...baseline, ...recent]).toEqual(run.slice(Math.max(0, end - 28), end));
                expect(recent).toHaveLength(Math.min(4, end));
            }
        }
    });
});

describe('the anchor week of a year', () => {
    const weeks = habitWeeks('2026-12-13', 5); // 12-13, 12-20, 12-27, 2027-01-03, 2027-01-10

    it('is the newest ended week that starts in that year', () => {
        expect(yearAnchor(weeks, 2026, '2027-01-03')).toBe('2026-12-27');
        expect(yearAnchor(weeks, 2027, '2027-01-03')).toBe('2027-01-03');
    });

    it('skips the week still running', () => {
        expect(yearAnchor(weeks, 2026, '2026-12-13')).toBe('2026-12-13');
    });

    it('is missing when the year has only the running week, or no week', () => {
        expect(yearAnchor(weeks, 2027, '2026-12-27')).toBeNull();
        expect(yearAnchor(weeks, 2025, '2027-01-03')).toBeNull();
    });
});

describe('averages', () => {
    it('counts a week with no logged activity as zero', () => {
        const weeks = [3, 0, 0, 1].map((trainingDays, i) => habitWeek(`2026-11-0${i + 1}`, { trainingDays }));
        expect(average(weeks, habit('training'))).toEqual({ mean: 1, weeks: 4 });
    });

    it('leaves a week without a spread out instead of counting it as zero', () => {
        const weeks = [0.5, null, 1.5].map((stdWakeHour, i) => habitWeek(`2026-11-0${i + 1}`, { stdWakeHour }));
        expect(average(weeks, habit('wake'))).toEqual({ mean: 60, weeks: 2 });
    });

    it('keeps a spread of exactly zero as a value', () => {
        const weeks = [0, 1].map((stdWakeHour, i) => habitWeek(`2026-11-0${i + 1}`, { stdWakeHour }));
        expect(average(weeks, habit('wake'))).toEqual({ mean: 30, weeks: 2 });
    });

    it('has no mean when no week has a value, or there are no weeks', () => {
        expect(average([habitWeek('2026-11-01')], habit('sleep'))).toEqual({ mean: null, weeks: 0 });
        expect(average([], habit('meditation'))).toEqual({ mean: null, weeks: 0 });
    });

    it('adds a count up over the weeks', () => {
        const weeks = [2, 0, 5].map((meditationCount, i) => habitWeek(`2026-11-0${i + 1}`, { meditationCount }));
        expect(total(weeks, habit('meditation'))).toBe(7);
        expect(total([], habit('meditation'))).toBe(0);
    });
});

describe('change against a baseline', () => {
    it('gives the difference and its share of the baseline', () => {
        expect(change(60, 48)).toEqual({ delta: 12, percent: 25 });
        expect(change(1.25, 2.5)).toEqual({ delta: -1.25, percent: -50 });
    });

    it('rounds half a percent the same way for a rise and a fall', () => {
        expect(change(165, 120)).toEqual({ delta: 45, percent: 38 });
        expect(change(75, 120)).toEqual({ delta: -45, percent: -38 });
    });

    it('has no percent against a baseline of zero', () => {
        expect(change(2, 0)).toEqual({ delta: 2, percent: null });
    });

    it('is missing when either side is missing', () => {
        expect(change(null, 48)).toBeNull();
        expect(change(60, null)).toBeNull();
    });

    it('prints a spread in whole minutes and a count with one decimal', () => {
        expect(formatChange(habit('sleep'), 18.37)).toBe('+18 min');
        expect(formatChange(habit('wake'), -8.22)).toBe('-8 min');
        expect(formatChange(habit('training'), 0.71)).toBe('+0.7 d');
        expect(formatChange(habit('training'), -1.04)).toBe('-1.0 d');
        expect(formatChange(habit('meditation'), -0.21)).toBe('-0.2');
    });

    it('rounds a rise and an equal fall to the same size', () => {
        expect([formatChange(habit('training'), 0.75), formatChange(habit('training'), -0.75)]).toEqual(['+0.8 d', '-0.8 d']);
        expect([formatChange(habit('sleep'), 7.5), formatChange(habit('sleep'), -7.5)]).toEqual(['+8 min', '-8 min']);
    });

    it('spells the unit out for reading aloud', () => {
        expect(formatChange(habit('sleep'), 18.37, true)).toBe('+18 minutes');
        expect(formatChange(habit('wake'), -1.2, true)).toBe('-1 minute');
        expect(formatChange(habit('training'), -1.04, true)).toBe('-1.0 days');
        expect(formatChange(habit('meditation'), -0.21, true)).toBe('-0.2 sessions');
    });

    it('gives a change that rounds to nothing no sign and no direction', () => {
        expect(formatChange(habit('sleep'), -0.4)).toBe('0 min');
        expect(formatChange(habit('meditation'), -0.04)).toBe('0.0');
        expect(formatChange(habit('training'), 0.04)).toBe('0.0 d');
        expect(direction(habit('sleep'), -0.4)).toBe('flat');
        expect(direction(habit('meditation'), 0.04)).toBe('flat');
    });

    it('points up or down by the rounded change', () => {
        expect(direction(habit('sleep'), 0.5)).toBe('up');
        expect(direction(habit('sleep'), -0.6)).toBe('down');
        expect(direction(habit('training'), 0.05)).toBe('up');
        expect(direction(habit('training'), -0.06)).toBe('down');
    });

    it('signs a percent', () => {
        expect([formatPercent(38), formatPercent(-100), formatPercent(0)]).toEqual(['+38%', '-100%', '0%']);
    });
});

describe('printed values', () => {
    it('rounds a spread to whole minutes', () => {
        expect(formatLevel(habit('sleep'), 67.2)).toBe('±67 min');
        expect(formatLevel(habit('workout'), 136.51)).toBe('±137 min');
    });

    it('names one day or session in the singular', () => {
        expect(formatLevel(habit('training'), 1)).toBe('1 day');
        expect(formatLevel(habit('training'), 3)).toBe('3 days');
        expect(formatLevel(habit('meditation'), 1.4)).toBe('1 session');
        expect(formatLevel(habit('meditation'), 0)).toBe('0 sessions');
    });

    it('keeps one decimal for a weekly average of a count', () => {
        expect(formatLevel(habit('training'), 2.068, true)).toBe('2.1 days');
        expect(formatLevel(habit('meditation'), 1, true)).toBe('1.0 sessions');
        expect(formatLevel(habit('wake'), 60.7, true)).toBe('±61 min');
    });

    it('says N/A when there is no value', () => {
        expect(formatLevel(habit('workout'), null)).toBe('N/A');
        expect(formatLevel(habit('training'), null, true)).toBe('N/A');
    });
});

describe('dates', () => {
    it('prints a day and a week from the written date', () => {
        expect(formatDay('2026-01-04')).toBe('Jan 4');
        expect(formatDay('2026-11-22', true)).toBe('Nov 22, 2026');
        expect(formatWeekRange(habitWeek('2026-11-22'))).toBe('Nov 22-28');
        expect(formatWeekRange(habitWeek('2026-12-27'))).toBe('Dec 27-Jan 2');
    });

    it('names the months a run of weeks spans', () => {
        const weeks = habitWeeks('2026-05-03', 26);
        expect(monthSpan(weeks)).toBe('May-Oct');
        expect(monthSpan(weeks, true)).toBe('May to October');
        expect(monthSpan(weeks.slice(0, 2))).toBe('May');
        expect(monthSpan([])).toBe('');
    });

    it('groups weeks by the month each starts in, January first', () => {
        const weeks = habitWeeks('2026-01-25', 6); // 01-25, 02-01, 02-08, 02-15, 02-22, 03-01
        expect(byMonth(weeks).map(({ month, weeks: w }) => [month, starts(w)])).toEqual([
            [0, ['2026-01-25']],
            [1, ['2026-02-01', '2026-02-08', '2026-02-15', '2026-02-22']],
            [2, ['2026-03-01']],
        ]);
        expect(byMonth([])).toEqual([]);
    });
});
