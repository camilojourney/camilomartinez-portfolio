// Synthetic weeks for the habits board tests. No real health record is used.
import type { WeeklyHabits } from './habit-stats';

const DAY_MS = 24 * 60 * 60 * 1000;
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** A week starting on `weekStart` (a Sunday, YYYY-MM-DD). Spreads are in hours, as stored; unset ones are missing. */
export function habitWeek(weekStart: string, values: Partial<WeeklyHabits> = {}): WeeklyHabits {
    return {
        weekStart,
        weekEnd: day(Date.parse(weekStart) + 6 * DAY_MS),
        meditationCount: 0,
        trainingDays: 0,
        avgWakeHour: null,
        stdWakeHour: null,
        avgWorkoutHour: null,
        stdWorkoutHour: null,
        avgSleepStartHour: null,
        stdSleepStartHour: null,
        ...values,
    };
}

/** `count` consecutive weeks from `firstWeek`, each built by `values(index)`. */
export function habitWeeks(firstWeek: string, count: number, values: (index: number) => Partial<WeeklyHabits> = () => ({})): WeeklyHabits[] {
    return Array.from({ length: count }, (_, index) => habitWeek(day(Date.parse(firstWeek) + index * 7 * DAY_MS), values(index)));
}
