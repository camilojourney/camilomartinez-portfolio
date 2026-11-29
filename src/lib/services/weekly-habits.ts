// The weekly habits the Accountability Partner page shows, worked out from the stored
// workouts and sleeps. The daily fetch rewrites them, so the page stays current; before,
// only backend/scripts/populate_weekly_habits.py wrote them, by hand, and the page stopped
// in July 2026. The rules are that script's:
// - a week runs Sunday to Saturday in local time (each record's own offset);
// - training days count the days with a weightlifting, running or boxing workout;
// - meditation counts sessions;
// - wake time is when a night's sleep ends, bedtime when it starts (naps are left out by the caller);
// - a bedtime before 06:00 belongs to the night before, so it is averaged as 24 to 30;
// - spreads are sample standard deviations in hours, and need two values;
// - a week with no training, no meditation and no wake time is not written.

export const TRAINING_SPORTS = ['weightlifting_msk', 'weightlifting', 'running', 'boxing'];
export const MEDITATION = 'meditation';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface HabitWorkout {
    start: Date | string;
    timezoneOffset: string;
    sport: string;
}

export interface HabitSleep {
    start: Date | string;
    end: Date | string;
    timezoneOffset: string;
}

export interface WeeklyHabits {
    /** YYYY-MM-DD, a Sunday. */
    weekStart: string;
    /** YYYY-MM-DD, the Saturday after. */
    weekEnd: string;
    meditationCount: number;
    trainingDays: number;
    avgWakeHour: number | null;
    stdWakeHour: number | null;
    avgWorkoutHour: number | null;
    stdWorkoutHour: number | null;
    avgSleepStartHour: number | null;
    stdSleepStartHour: number | null;
}

/** The time where the record happened, as a Date whose UTC fields read as that local time; null when unreadable. */
function localTime(at: Date | string, offset: string): Date | null {
    const match = /^([+-])(\d{2}):(\d{2})$/.exec(offset.trim());
    const ms = new Date(at).getTime();
    if (!match || Number.isNaN(ms)) return null;
    const minutes = (Number(match[2]) * 60 + Number(match[3])) * (match[1] === '-' ? -1 : 1);
    return new Date(ms + minutes * 60 * 1000);
}

const dayOf = (local: Date) => local.toISOString().slice(0, 10);
const hourOf = (local: Date) => local.getUTCHours() + local.getUTCMinutes() / 60;
const round2 = (value: number | null) => (value === null ? null : Math.round(value * 100) / 100);

/** The Sunday that starts the week holding `at`, read in UTC, as YYYY-MM-DD. */
export function weekStartOn(at: Date): string {
    const midnight = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate());
    return dayOf(new Date(midnight - at.getUTCDay() * DAY_MS));
}

function mean(values: number[]): number | null {
    return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null;
}

function sampleSd(values: number[]): number | null {
    if (values.length < 2) return null;
    const m = values.reduce((sum, v) => sum + v, 0) / values.length;
    return Math.sqrt(values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1));
}

interface Week {
    meditation: number;
    trainingDays: Set<string>;
    workoutHours: number[];
    wakeHours: number[];
    bedHours: number[];
}

function summary(weekStart: string, week: Week): WeeklyHabits {
    const bed = mean(week.bedHours);
    return {
        weekStart,
        weekEnd: dayOf(new Date(Date.parse(weekStart) + 6 * DAY_MS)),
        meditationCount: week.meditation,
        trainingDays: week.trainingDays.size,
        avgWakeHour: round2(mean(week.wakeHours)),
        stdWakeHour: round2(sampleSd(week.wakeHours)),
        avgWorkoutHour: round2(mean(week.workoutHours)),
        stdWorkoutHour: round2(sampleSd(week.workoutHours)),
        avgSleepStartHour: round2(bed !== null && bed >= 24 ? bed - 24 : bed),
        stdSleepStartHour: round2(sampleSd(week.bedHours)),
    };
}

/** Every week from `firstWeek` (a Sunday, YYYY-MM-DD) on that has something to show, oldest first. */
export function weeklyHabits(workouts: HabitWorkout[], sleeps: HabitSleep[], firstWeek: string): WeeklyHabits[] {
    const weeks = new Map<string, Week>();
    const weekOf = (local: Date) => {
        const start = weekStartOn(local);
        const found = weeks.get(start) ?? { meditation: 0, trainingDays: new Set<string>(), workoutHours: [], wakeHours: [], bedHours: [] };
        weeks.set(start, found);
        return found;
    };

    for (const workout of workouts) {
        const local = localTime(workout.start, workout.timezoneOffset);
        if (!local) continue;
        if (workout.sport === MEDITATION) weekOf(local).meditation += 1;
        if (TRAINING_SPORTS.includes(workout.sport)) {
            const week = weekOf(local);
            week.trainingDays.add(dayOf(local));
            week.workoutHours.push(hourOf(local));
        }
    }
    for (const sleep of sleeps) {
        const woke = localTime(sleep.end, sleep.timezoneOffset);
        if (woke) weekOf(woke).wakeHours.push(hourOf(woke));
        const slept = localTime(sleep.start, sleep.timezoneOffset);
        if (slept) weekOf(slept).bedHours.push(hourOf(slept) < 6 ? hourOf(slept) + 24 : hourOf(slept));
    }

    return [...weeks.entries()]
        .filter(([start, week]) => start >= firstWeek && (week.meditation > 0 || week.trainingDays.size > 0 || week.wakeHours.length > 0))
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([start, week]) => summary(start, week));
}
