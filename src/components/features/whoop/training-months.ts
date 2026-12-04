/** Monthly training totals for the Training analytics charts, worked out on the server from the logged workouts. */

export const SPORTS = ['Weightlifting', 'Running', 'Boxing'] as const;
export type Sport = typeof SPORTS[number];

const SPORT_BY_NAME: Record<string, Sport> = {
    weightlifting: 'Weightlifting', weightlifting_msk: 'Weightlifting', running: 'Running', boxing: 'Boxing',
};

export interface LoggedWorkout {
    sport_name: string | null;
    start_time: string | Date;
    end_time: string | Date;
    /** The offset the workout was logged in, as +HH:MM or -HH:MM. */
    timezone_offset: string | null;
}

export interface TrainingMonth {
    /** YYYY-MM, in the time zone each workout was logged in. */
    month: string;
    /** Distinct days with any logged workout. */
    trainingDays: number;
    daysInMonth: number;
    hours: Record<Sport, number>;
    sessions: Record<Sport, number>;
}

/** The calendar date a workout started on where it was logged; the UTC date when the offset is unusable. */
export function localDateKey(startTime: string | Date, timezoneOffset: string | null): string | null {
    const start = new Date(startTime).getTime();
    if (Number.isNaN(start)) return null;
    const [, sign, hours, minutes] = /^([+-])(\d{2}):(\d{2})$/.exec(timezoneOffset ?? '') ?? [];
    const offsetMinutes = sign ? (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes)) : 0;
    return new Date(start + offsetMinutes * 60_000).toISOString().slice(0, 10);
}

const noSports = (): Record<Sport, number> => ({ Weightlifting: 0, Running: 0, Boxing: 0 });

/** One row per month with a logged workout, oldest first. Hours and sessions count the three charted sports only. */
export function trainingMonths(workouts: readonly LoggedWorkout[]): TrainingMonth[] {
    const months = new Map<string, { days: Set<string>; hours: Record<Sport, number>; sessions: Record<Sport, number> }>();
    for (const workout of workouts) {
        const date = localDateKey(workout.start_time, workout.timezone_offset);
        if (!date) continue;
        const key = date.slice(0, 7);
        const month = months.get(key) ?? { days: new Set<string>(), hours: noSports(), sessions: noSports() };
        months.set(key, month);
        month.days.add(date);
        const sport = SPORT_BY_NAME[(workout.sport_name ?? '').toLowerCase()];
        const hours = (new Date(workout.end_time).getTime() - new Date(workout.start_time).getTime()) / 3_600_000;
        if (!sport || !Number.isFinite(hours) || hours < 0) continue;
        month.hours[sport] += hours;
        month.sessions[sport] += 1;
    }
    return [...months].sort(([a], [b]) => a.localeCompare(b)).map(([month, { days, hours, sessions }]) => ({
        month,
        trainingDays: days.size,
        daysInMonth: new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate(),
        // Hundredths of an hour are finer than anything the charts show.
        hours: { Weightlifting: round(hours.Weightlifting), Running: round(hours.Running), Boxing: round(hours.Boxing) },
        sessions,
    }));
}

const round = (hours: number) => Math.round(hours * 100) / 100;
