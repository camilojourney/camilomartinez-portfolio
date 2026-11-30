import { describe, expect, it, vi } from 'vitest';
import { WhoopDatabaseService } from './whoop-database';

vi.mock('@vercel/postgres', () => ({ sql: vi.fn() }));

// Synthetic rows shaped as Postgres returns them: numeric columns arrive as strings.
const rows = [
    {
        week_start: '2099-01-04', week_end: '2099-01-10', meditation_count: 2, workout_count: 4,
        avg_wake_hour: '7.87', std_wake_hour: '0.76', avg_workout_hour: '13.90', std_workout_hour: '3.88',
        avg_sleep_start_hour: '1.13', std_sleep_start_hour: '0.00',
    },
    {
        week_start: '2099-01-11', week_end: '2099-01-17', meditation_count: null, workout_count: '0',
        avg_wake_hour: '7.98', std_wake_hour: null, avg_workout_hour: null, std_workout_hour: null,
        avg_sleep_start_hour: '1.25', std_sleep_start_hour: null,
    },
];

describe('reading the weekly habits', () => {
    const read = async (result: unknown[]) => {
        const db = vi.fn().mockResolvedValue({ rows: result });
        const weeks = await new WhoopDatabaseService().getWeeklyHabits(db as never);
        return { db, weeks };
    };

    it('returns each week with its written dates and numbers', async () => {
        const { weeks } = await read(rows);
        expect(weeks[0]).toEqual({
            weekStart: '2099-01-04', weekEnd: '2099-01-10', meditationCount: 2, trainingDays: 4,
            avgWakeHour: 7.87, stdWakeHour: 0.76, avgWorkoutHour: 13.9, stdWorkoutHour: 3.88,
            avgSleepStartHour: 1.13, stdSleepStartHour: 0,
        });
    });

    it('keeps a missing spread missing and reads a missing count as zero', async () => {
        const { weeks } = await read(rows);
        expect(weeks[1]).toMatchObject({
            meditationCount: 0, trainingDays: 0, stdWakeHour: null, avgWorkoutHour: null, stdWorkoutHour: null, stdSleepStartHour: null,
        });
    });

    it('asks for the dates as text, oldest week first, in one query', async () => {
        const { db } = await read([]);
        expect(db).toHaveBeenCalledTimes(1);
        const query = (db.mock.calls[0]![0] as string[]).join('');
        expect(query).toContain("TO_CHAR(week_start_date, 'YYYY-MM-DD') AS week_start");
        expect(query).toContain('ORDER BY week_start_date ASC');
    });

    it('returns no weeks for an empty table', async () => {
        expect((await read([])).weeks).toEqual([]);
    });
});
