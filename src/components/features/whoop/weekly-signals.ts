import type { DashboardWorkoutData } from '@/types/whoop';
import { dailyMeans, mondayFor } from './weekly-recovery';

type Series = ReadonlyMap<string, number>;
export interface MorningReading {
    date: string; // WHOOP wake date, not bedtime.
    hrvMs?: number;
    restingBpm?: number;
    hoursAsleep?: number;
}

const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
const mean = (ns: number[]) => sum(ns) / ns.length;
const offset = (date: string, days: number) =>
    new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
const weekdays = (end: string) => (new Date(end).getUTCDay() + 6) % 7 + 1;
const datesEnding = (end: string, count: number) =>
    Array.from({ length: count }, (_, i) => offset(end, i + 1 - count));

function valuesOn(dates: string[], read: (d: string) => number | undefined) {
    const values = dates.flatMap(d => read(d) ?? []);
    return values.length === dates.length ? values : null;
}

function fullMean(series: Series, end: string, n: number) {
    const values = valuesOn(datesEnding(end, n), d => series.get(d));
    return values && mean(values);
}

function compare(end: string, read: (d: string) => number | undefined, aggregate: (ns: number[]) => number) {
    const dates = datesEnding(end, weekdays(end)).filter(d => read(d) !== undefined);
    if (!dates.length) return { current: null, usual: null, weeks: 0, days: 0 };
    const past = [1, 2, 3, 4].flatMap(w => {
        const values = valuesOn(dates.map(d => offset(d, -7 * w)), read);
        return values ? [aggregate(values)] : [];
    });
    return {
        current: aggregate(dates.map(d => read(d)!)),
        usual: past.length >= 2 ? mean(past) : null,
        weeks: past.length, days: dates.length,
    };
}

function seriesFor(rows: MorningReading[], key: keyof Omit<MorningReading, 'date'>) {
    return dailyMeans(rows.flatMap(row => {
        const value = row[key];
        return value === undefined ? [] : [[row.date, value] as const];
    }), v => Number.isFinite(v) && v > 0);
}

function workoutsByDay(rows: DashboardWorkoutData[]) {
    const days = new Set<string>();
    for (const row of rows) {
        const at = new Date(row.start_time);
        if (Number.isFinite(at.getTime())) days.add(at.toISOString().slice(0, 10));
    }
    return (d: string) => days.size ? Number(days.has(d)) : undefined;
}

function stressWindow(asOf: string, hrv: Series, recovery: Series) {
    // Only closed Monday-Sunday windows. Do not bridge a missing day or count a partial week.
    const sunday = offset(asOf, -(new Date(asOf).getUTCDay()));
    const windows = [-3, -2, -1, 0].map(w => {
        const end = offset(sunday, w * 7);
        return { end, hrv: fullMean(hrv, end, 30), recovery: fullMean(recovery, end, 7) };
    });
    const ready = windows.every(w => w.hrv !== null) && windows.slice(1).every(w => w.recovery !== null);
    const falling = windows.slice(1).every((w, i) => w.hrv! < windows[i]!.hrv! && w.recovery! >= 67);
    return { windows, flag: ready ? falling : null };
}

export function weeklySignals(
    daily: { strain: Series; recovery: Series }, workouts: DashboardWorkoutData[], readings: MorningReading[] = [],
) {
    const end = [...daily.recovery.keys()].filter(date => mondayFor(date) !== null).sort().at(-1);
    if (!end) return null;
    const recoveryAt = (d: string) => daily.recovery.get(d);
    const recovery = compare(end, recoveryAt, mean);
    const previous = compare(offset(end, -7), recoveryAt, mean);
    const strain = compare(end, d => daily.strain.get(d), sum);
    const hrv = seriesFor(readings, 'hrvMs');
    const pulse = seriesFor(readings, 'restingBpm');
    const sleep = seriesFor(readings, 'hoursAsleep');
    return {
        end, start: mondayFor(end)!, recovery, strain,
        trained: compare(end, workoutsByDay(workouts), sum),
        slept: compare(end, d => sleep.get(d), sum),
        red: compare(end, recoveryAt, ns => ns.filter(n => n < 34).length),
        highLoad: strain.usual === null ? null : strain.current! > strain.usual * 1.1,
        lowRecovery: recovery.usual === null || previous.usual === null ? null
            : recovery.current! < recovery.usual && previous.current! < previous.usual,
        morning: [hrv, pulse].map(s => ({
            recent: fullMean(s, end, 7), baseline: fullMean(s, end, 30),
            recentDays: datesEnding(end, 7).filter(d => s.has(d)).length,
            baselineDays: datesEnding(end, 30).filter(d => s.has(d)).length,
        })),
        hasVitals: hrv.size > 0 || pulse.size > 0,
        hasHrv: hrv.size > 0,
        stress: stressWindow(end, hrv, daily.recovery),
    };
}
