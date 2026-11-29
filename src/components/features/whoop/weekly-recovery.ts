import type { DashboardStrainData, DashboardStrainRecoveryData } from '@/types/whoop';

export interface WeeklyPoint {
    week: string;
    days: number;
    strainSum: number;
    value: number;
}

export function mondayFor(date: string) {
    const monday = new Date(date + 'T00:00:00Z');
    if (!Number.isFinite(monday.getTime()) || monday.toISOString().slice(0, 10) !== date) return null;
    monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
    return monday.toISOString().slice(0, 10);
}

export function dailyMeans(rows: ReadonlyArray<readonly [string, number]>, accept: (v: number) => boolean) {
    const days = new Map<string, number[]>();
    for (const [date, value] of rows) {
        const values = days.get(date) ?? [];
        values.push(value);
        days.set(date, values);
    }
    const result = new Map<string, number>();
    for (const [date, values] of days) {
        if (values.every(accept)) result.set(date, values.reduce((a, b) => a + b, 0) / values.length);
    }
    return result;
}

export const validStrain = (value: number) => value > 0 && value <= 21;
export const validRecovery = (value: number) => value > 0 && value <= 100 && value !== 5;

export function dailyReadings(strain: DashboardStrainData[], recovery: DashboardStrainRecoveryData[]) {
    // strain_date labels recovery; the strain in that pair belongs to the previous available cycle.
    const xs = dailyMeans(strain.map(row => [row.formatted_date, row.strain]), validStrain);
    const ys = dailyMeans(recovery.map(row => [row.strain_date, row.recovery_score]), validRecovery);
    return { strain: xs, recovery: ys };
}

export function weeklyRecovery(strain: DashboardStrainData[], recovery: DashboardStrainRecoveryData[]): WeeklyPoint[] {
    return matchedRecovery(strain, recovery).week;
}

export function weeklyPoints(xs: ReadonlyMap<string, number>, ys: ReadonlyMap<string, number>): WeeklyPoint[] {
    const weeks = new Map<string, WeeklyPoint>();
    for (const [date, x] of xs) {
        const y = ys.get(date);
        const week = mondayFor(date);
        if (y === undefined || !week) continue;
        const row = weeks.get(week) ?? { week, days: 0, strainSum: 0, value: 0 };
        row.days++;
        row.strainSum += x;
        row.value += y;
        weeks.set(week, row);
    }
    return [...weeks.values()].sort((a,b) => a.week.localeCompare(b.week))
        .map(row => ({ ...row, value: row.value / row.days }));
}


export function comparisonSeries(strain: ReadonlyMap<string, number>, outcome: ReadonlyMap<string, number>) {
    const day = [...strain].sort(([a], [b]) => a.localeCompare(b)).flatMap(([date, value]) => {
        const reading = outcome.get(date);
        return reading === undefined || !mondayFor(date) ? [] : [{ week: date, days: 1, strainSum: value, value: reading }];
    });
    return { day, week: weeklyPoints(strain, outcome) };
}

export const matchedRecovery = (strain: DashboardStrainData[], recovery: DashboardStrainRecoveryData[]) => {
    const rows = dailyReadings(strain, recovery);
    return comparisonSeries(rows.strain, rows.recovery);
};

export type ComparisonSeries = ReturnType<typeof comparisonSeries>;
