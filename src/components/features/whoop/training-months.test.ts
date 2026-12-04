import { describe, expect, it } from 'vitest';
import { localDateKey, trainingMonths, type LoggedWorkout } from './training-months';

const workout = (sport_name: string | null, start: string, minutes: number, timezone_offset: string | null = '+00:00'): LoggedWorkout => ({
    sport_name, start_time: start, end_time: new Date(Date.parse(start) + minutes * 60_000).toISOString(), timezone_offset,
});

describe('local date of a workout', () => {
    it('uses the offset the workout was logged in, on either side of midnight', () => {
        expect(localDateKey('2026-02-01T03:30:00Z', '-05:00')).toBe('2026-01-31');
        expect(localDateKey('2026-01-31T20:30:00Z', '+05:30')).toBe('2026-02-01');
        expect(localDateKey(new Date('2026-02-01T03:30:00Z'), '-05:00')).toBe('2026-01-31');
    });

    it('falls back to the UTC date without a usable offset, and gives nothing for an unusable time', () => {
        expect(localDateKey('2026-02-01T03:30:00Z', null)).toBe('2026-02-01');
        expect(localDateKey('2026-02-01T03:30:00Z', 'EST')).toBe('2026-02-01');
        expect(localDateKey('not a time', '+00:00')).toBeNull();
    });
});

describe('training months', () => {
    it('adds hours and sessions by sport and counts each training day once', () => {
        expect(trainingMonths([
            workout('running', '2026-02-03T12:00:00Z', 30), workout('Running', '2026-02-03T18:00:00Z', 45),
            workout('weightlifting_msk', '2026-02-04T12:00:00Z', 60), workout('weightlifting', '2026-02-10T12:00:00Z', 90),
            workout('boxing', '2026-01-20T12:00:00Z', 50),
        ])).toEqual([
            { month: '2026-01', trainingDays: 1, daysInMonth: 31, hours: { Weightlifting: 0, Running: 0, Boxing: 0.83 }, sessions: { Weightlifting: 0, Running: 0, Boxing: 1 } },
            { month: '2026-02', trainingDays: 3, daysInMonth: 28, hours: { Weightlifting: 2.5, Running: 1.25, Boxing: 0 }, sessions: { Weightlifting: 2, Running: 2, Boxing: 0 } },
        ]);
    });

    it('files a late-evening workout under the month it was logged in, not the UTC month', () => {
        const [month] = trainingMonths([workout('running', '2026-03-01T02:00:00Z', 60, '-05:00')]);
        expect(month).toMatchObject({ month: '2026-02', trainingDays: 1, hours: { Running: 1 } });
    });

    it('counts a day for any logged workout but hours only for the three charted sports', () => {
        expect(trainingMonths([workout('cycling', '2024-02-29T12:00:00Z', 60), workout(null, '2024-02-28T12:00:00Z', 60)])).toEqual([
            { month: '2024-02', trainingDays: 2, daysInMonth: 29, hours: { Weightlifting: 0, Running: 0, Boxing: 0 }, sessions: { Weightlifting: 0, Running: 0, Boxing: 0 } },
        ]);
    });

    it('leaves out a workout with no usable start and the hours of one that ends before it starts', () => {
        expect(trainingMonths([{ ...workout('running', '2026-05-04T12:00:00Z', 60), start_time: 'not a time' }])).toEqual([]);
        const [month] = trainingMonths([workout('running', '2026-05-05T12:00:00Z', -30), { ...workout('boxing', '2026-05-06T12:00:00Z', 30), end_time: 'unknown' }]);
        expect(month).toMatchObject({ trainingDays: 2, hours: { Running: 0, Boxing: 0 }, sessions: { Running: 0, Boxing: 0 } });
    });
});
