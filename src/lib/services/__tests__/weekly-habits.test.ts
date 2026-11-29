import { describe, expect, it } from 'vitest';

import { weekStartOn, weeklyHabits, type HabitSleep, type HabitWorkout } from '../weekly-habits';

// Times are given in UTC; the records say they happened at UTC-05:00, as WHOOP stores them.
const NY = '-05:00';
const workout = (start: string, sport: string): HabitWorkout => ({ start, timezoneOffset: NY, sport });
const sleep = (start: string, end: string): HabitSleep => ({ start, end, timezoneOffset: NY });
const noWeek = (): never => {
    throw new Error('expected a week');
};

describe('the weekly habits', () => {
    it('places a record in the Sunday-to-Saturday week of its local time, not of UTC', () => {
        // Saturday 28 Nov 2026 23:30 local is Sunday 29 Nov 04:30 UTC.
        const [week = noWeek()] = weeklyHabits([workout('2026-11-29T04:30:00Z', 'running')], [], '2026-01-04');
        expect(week.weekStart).toBe('2026-11-22');
        expect(week.weekEnd).toBe('2026-11-28');
    });

    it('counts training days once each, meditation per session, and leaves other sports out', () => {
        const [week = noWeek()] = weeklyHabits(
            [
                workout('2026-11-23T12:00:00Z', 'weightlifting_msk'),
                workout('2026-11-23T22:00:00Z', 'running'),
                workout('2026-11-24T12:00:00Z', 'boxing'),
                workout('2026-11-25T12:00:00Z', 'cycling'),
                workout('2026-11-25T13:00:00Z', 'meditation'),
                workout('2026-11-26T13:00:00Z', 'meditation'),
            ],
            [],
            '2026-11-22',
        );
        expect(week.trainingDays).toBe(2);
        expect(week.meditationCount).toBe(2);
        // 07:00, 17:00 and 07:00 local.
        expect(week.avgWorkoutHour).toBe(10.33);
        expect(week.stdWorkoutHour).toBe(5.77);
    });

    it('reads a bedtime after midnight as the same night, and wake time from when sleep ends', () => {
        const [week = noWeek()] = weeklyHabits(
            [],
            [
                sleep('2026-11-24T04:00:00Z', '2026-11-24T12:00:00Z'), // 23:00 to 07:00 local
                sleep('2026-11-25T06:00:00Z', '2026-11-25T14:00:00Z'), // 01:00 to 09:00 local
            ],
            '2026-11-22',
        );
        expect(week.avgSleepStartHour).toBe(0);
        expect(week.stdSleepStartHour).toBe(1.41);
        expect(week.avgWakeHour).toBe(8);
        expect(week.stdWakeHour).toBe(1.41);
    });

    it('gives no spread for a week with a single value', () => {
        const [week = noWeek()] = weeklyHabits([], [sleep('2026-11-24T04:00:00Z', '2026-11-24T12:00:00Z')], '2026-11-22');
        expect(week.avgWakeHour).toBe(7);
        expect(week.stdWakeHour).toBeNull();
        expect(week.avgWorkoutHour).toBeNull();
        expect(week.trainingDays).toBe(0);
    });

    it('returns the weeks from the first one asked for, oldest first, and skips weeks with nothing to show', () => {
        const weeks = weeklyHabits(
            [
                workout('2026-12-08T12:00:00Z', 'running'),
                workout('2026-11-24T12:00:00Z', 'running'),
                workout('2026-11-10T12:00:00Z', 'running'),
                workout('2026-12-01T12:00:00Z', 'cycling'),
            ],
            [],
            '2026-11-22',
        );
        expect(weeks.map((week) => week.weekStart)).toEqual(['2026-11-22', '2026-12-06']);
    });

    it('writes no week that holds only a bedtime, as the old script did', () => {
        // To bed Saturday 28 November 23:00, awake Sunday 29 November 07:00, local time.
        const weeks = weeklyHabits([], [sleep('2026-11-29T04:00:00Z', '2026-11-29T12:00:00Z')], '2026-11-22');
        expect(weeks.map((week) => week.weekStart)).toEqual(['2026-11-29']);
    });

    it('skips a record whose time zone cannot be read', () => {
        const weeks = weeklyHabits([{ start: '2026-11-24T12:00:00Z', timezoneOffset: 'EST', sport: 'running' }], [], '2026-11-22');
        expect(weeks).toEqual([]);
    });

    it('names the Sunday that starts a week', () => {
        expect(weekStartOn(new Date('2026-11-28T23:00:00Z'))).toBe('2026-11-22');
        expect(weekStartOn(new Date('2026-11-29T00:00:00Z'))).toBe('2026-11-29');
    });
});
