// What the Accountability Partner board works out from the stored weekly habits.
// The rules, in one place:
// - the board shows five habits in a fixed order: sleep, meditation, workout, training, wake;
// - a count (meditation sessions, training days) is averaged over every week, zeros included;
// - a spread (bedtime, workout start, wake time) is a sample SD in minutes; a week with fewer
//   than two records has none, and is left out of an average rather than counted as zero;
// - "last week" is the newest week that has ended; the week still running is never compared;
// - the last 4 weeks are the four recorded weeks ending at an anchor week, and the prior
//   6-month baseline is the 24 recorded weeks just before them, so the two never overlap;
// - a week belongs to the year and month written in its start date, in every time zone.

import { weekStartOn, type WeeklyHabits } from '@/lib/services/weekly-habits';

export type { WeeklyHabits };

export type HabitKey = 'sleep' | 'meditation' | 'workout' | 'training' | 'wake';

export interface Habit {
    key: HabitKey;
    kind: 'count' | 'spread';
    /** One of what the habit is measured in: a count's "day" or "session", a spread's "min". */
    unit: 'day' | 'session' | 'min';
    /** The week's value: a count, or a spread in minutes; null when the week has none. */
    read: (week: WeeklyHabits) => number | null;
}

const minutes = (hours: number | null) => (hours === null ? null : hours * 60);

/** The board's habits, in the order every part of the board shows them. */
export const HABITS: readonly Habit[] = [
    { key: 'sleep', kind: 'spread', unit: 'min', read: week => minutes(week.stdSleepStartHour) },
    { key: 'meditation', kind: 'count', unit: 'session', read: week => week.meditationCount },
    { key: 'workout', kind: 'spread', unit: 'min', read: week => minutes(week.stdWorkoutHour) },
    { key: 'training', kind: 'count', unit: 'day', read: week => week.trainingDays },
    { key: 'wake', kind: 'spread', unit: 'min', read: week => minutes(week.stdWakeHour) },
];

const RECENT_WEEKS = 4;
const BASELINE_WEEKS = 24;
const DAY_MS = 24 * 60 * 60 * 1000;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 0 for January. Read from the written date, so it never shifts with a time zone. */
export const monthOf = (day: string) => Number(day.slice(5, 7)) - 1;
export const yearOf = (day: string) => Number(day.slice(0, 4));
export const monthName = (month: number, long = false) => (long ? MONTHS[month] ?? '' : (MONTHS[month] ?? '').slice(0, 3));

/** "Jan 4" for 2026-01-04; "Jan 4, 2026" with the year. */
export function formatDay(day: string, withYear = false): string {
    const label = `${monthName(monthOf(day))} ${Number(day.slice(8, 10))}`;
    return withYear ? `${label}, ${yearOf(day)}` : label;
}

/** "Nov 22-28", or "Dec 27-Jan 2" when the week crosses a month. */
export function formatWeekRange(week: WeeklyHabits): string {
    const sameMonth = monthOf(week.weekStart) === monthOf(week.weekEnd);
    return `${formatDay(week.weekStart)}-${sameMonth ? Number(week.weekEnd.slice(8, 10)) : formatDay(week.weekEnd)}`;
}

/** The months a run of weeks starts in: "May-Oct" or "May to October"; one name when they share a month. */
export function monthSpan(weeks: WeeklyHabits[], long = false): string {
    const first = weeks[0];
    const last = weeks[weeks.length - 1];
    if (!first || !last) return '';
    const from = monthName(monthOf(first.weekStart), long);
    const to = monthName(monthOf(last.weekStart), long);
    return from === to ? from : `${from}${long ? ' to ' : '-'}${to}`;
}

/** The Sunday that starts the newest week that has ended by `today`, as YYYY-MM-DD. */
export function lastCompletedWeekStart(today: Date): string {
    return weekStartOn(new Date(today.getTime() - 7 * DAY_MS));
}

export interface Average {
    /** Null when no week had a value. */
    mean: number | null;
    /** How many weeks had a value. */
    weeks: number;
}

export function average(weeks: WeeklyHabits[], habit: Habit): Average {
    const values = weeks.map(habit.read).filter((value): value is number => value !== null);
    return {
        mean: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null,
        weeks: values.length,
    };
}

export interface ComparisonWindows {
    /** Up to four recorded weeks ending at the anchor, oldest first. */
    recent: WeeklyHabits[];
    /** Up to 24 recorded weeks just before them, oldest first. */
    baseline: WeeklyHabits[];
}

/** `weeks` must be oldest first. Weeks after `anchor` (a week start, YYYY-MM-DD) take no part. */
export function comparisonWindows(weeks: WeeklyHabits[], anchor: string): ComparisonWindows {
    const end = weeks.filter(week => week.weekStart <= anchor).length;
    const start = Math.max(0, end - RECENT_WEEKS);
    return { recent: weeks.slice(start, end), baseline: weeks.slice(Math.max(0, start - BASELINE_WEEKS), start) };
}

/** The newest week of `year` that has ended, as its start date; null when the year has none. */
export function yearAnchor(weeks: WeeklyHabits[], year: number, lastCompleted: string): string | null {
    const ended = weeks.filter(week => yearOf(week.weekStart) === year && week.weekStart <= lastCompleted);
    return ended[ended.length - 1]?.weekStart ?? null;
}

export interface Change {
    delta: number;
    /** The change as a share of the baseline, in whole percent; null when the baseline is zero. */
    percent: number | null;
}

/** How `value` differs from a baseline mean; null when either is missing. */
export function change(value: number | null, baseline: number | null): Change | null {
    if (value === null || baseline === null) return null;
    const delta = value - baseline;
    return { delta, percent: baseline === 0 ? null : roundSigned((delta / baseline) * 100) };
}

/** Rounds a half away from zero, so a rise and an equal fall print the same size. */
function roundSigned(value: number, scale = 1): number {
    const size = Math.round(Math.abs(value) * scale) / scale;
    return size === 0 ? 0 : Math.sign(value) * size;
}

/** A change as the board prints it: whole minutes for a spread, one decimal for a count. */
const shown = (habit: Habit, delta: number) => roundSigned(delta, habit.kind === 'spread' ? 1 : 10);

/** Which way a change points once it is rounded the way the board prints it. */
export function direction(habit: Habit, delta: number): 'up' | 'down' | 'flat' {
    const rounded = shown(habit, delta);
    return rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat';
}

/**
 * "+18 min", "-0.2", "+0.7 d"; a change that rounds to nothing carries no sign.
 * With `spelled`, the unit is written out for reading aloud: "+18 minutes", "-0.2 sessions", "+0.7 days".
 */
export function formatChange(habit: Habit, delta: number, spelled = false): string {
    const rounded = shown(habit, delta);
    const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
    const size = Math.abs(rounded);
    if (habit.kind === 'spread') return `${sign}${size} ${spelled ? (size === 1 ? 'minute' : 'minutes') : 'min'}`;
    if (spelled) return `${sign}${size.toFixed(1)} ${habit.unit}s`;
    return `${sign}${size.toFixed(1)}${habit.unit === 'day' ? ' d' : ''}`;
}

/** "+38%" or "-100%". */
export const formatPercent = (percent: number) => `${percent > 0 ? '+' : ''}${percent}%`;

/**
 * A value in the habit's unit: "±53 min", "3 days", "1 session"; "N/A" when there is none.
 * With `decimal`, a count keeps one decimal, as a weekly average does: "2.1 days".
 */
export function formatLevel(habit: Habit, value: number | null, decimal = false): string {
    if (value === null) return 'N/A';
    if (habit.kind === 'spread') return `±${Math.round(value)} min`;
    if (decimal) return `${value.toFixed(1)} ${habit.unit}s`;
    const whole = Math.round(value);
    return `${whole} ${habit.unit}${whole === 1 ? '' : 's'}`;
}

export interface MonthWeeks {
    /** 0 for January. */
    month: number;
    weeks: WeeklyHabits[];
}

/** One year's weeks grouped by the month each starts in, January first; months without weeks are left out. */
export function byMonth(weeks: WeeklyHabits[]): MonthWeeks[] {
    const months = new Map<number, WeeklyHabits[]>();
    for (const week of weeks) {
        const month = monthOf(week.weekStart);
        months.set(month, [...(months.get(month) ?? []), week]);
    }
    return [...months.entries()].sort(([a], [b]) => a - b).map(([month, monthWeeks]) => ({ month, weeks: monthWeeks }));
}

/** A count added up over the weeks. */
export const total = (weeks: WeeklyHabits[], habit: Habit) =>
    weeks.reduce((sum, week) => sum + (habit.read(week) ?? 0), 0);
