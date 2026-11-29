import { sql } from '@/lib/db/db';
import { comparisonSeries, dailyMeans, mondayFor, validRecovery, validStrain } from '@/components/features/whoop/weekly-recovery';
import type { MorningReading } from '@/components/features/whoop/weekly-signals';

interface CycleMorning {
    date: string;
    strain: number | null;
    recovery: number | null;
    hrv: number | null;
    pulse: number | null;
    sleepScore?: number | null;
}

export async function loadCycleMornings(): Promise<{ rows: CycleMorning[] }> {
    if (process.env.ALLOW_PUBLIC_DASHBOARD_DATA !== 'true') return { rows: [] };
    // Day is the end of the linked main sleep in its recorded offset, not the upload date.
    // Never mix accounts if this single-owner dashboard's source changes.
    return sql<CycleMorning>`
        SELECT to_char((s.end_time AT TIME ZONE 'UTC') + s.timezone_offset::interval, 'YYYY-MM-DD') AS date,
               c.strain::float8 AS strain, r.recovery_percentage::float8 AS recovery,
               r.hrv_rmssd_ms::float8 AS hrv, r.resting_heart_rate_bpm::float8 AS pulse,
               CASE WHEN s.score_state = 'SCORED' THEN s.sleep_performance_percentage::float8 END AS "sleepScore"
        FROM whoop_recovery r
        JOIN whoop_cycles c ON c.id = r.cycle_id AND c.user_id = r.user_id
        JOIN whoop_sleep s ON s.id = r.sleep_id AND s.user_id = r.user_id
        WHERE c.user_id = (SELECT min(user_id) FROM whoop_cycles HAVING count(DISTINCT user_id) = 1)
          AND NOT s.is_nap AND s.end_time IS NOT NULL
          AND s.timezone_offset ~ '^[+-][0-9]{2}:[0-9]{2}$'
          AND r.score_state = 'SCORED' AND c.score_state = 'SCORED'
    `;
}

export function cleanMorningHistory(rows: CycleMorning[]) {
    const byDay = (field: keyof Omit<CycleMorning,'date'>, accept: (v: number) => boolean) =>
        dailyMeans(rows.map(row => [row.date, row[field] ?? NaN]), accept);
    const xs = byDay('strain',validStrain);
    const recoveries = byDay('recovery',validRecovery);
    const hrv = byDay('hrv', v => Number.isFinite(v) && v > 0);
    const pulse = byDay('pulse', v => Number.isFinite(v) && v > 0);
    const eligible = new Map([...xs].filter(([date]) => recoveries.has(date)));
    const readings: MorningReading[] = [...eligible.keys()].map(date => ({
        date, hrvMs: hrv.get(date), restingBpm: pulse.get(date),
    }));
    const sleepScore = byDay('sleepScore', v => Number.isFinite(v) && v >= 0 && v <= 100);
    const matchNextMorning = (outcome: ReadonlyMap<string, number>) => {
        const matched = new Map<string, number>();
        for (const date of eligible.keys()) {
            if (!mondayFor(date)) continue;
            const wake = new Date(date + 'T00:00:00Z');
            wake.setUTCDate(wake.getUTCDate() + 1);
            const wakeDate = wake.toISOString().slice(0, 10);
            const value = outcome.get(wakeDate);
            if (value !== undefined && recoveries.has(wakeDate)) matched.set(date, value);
        }
        return comparisonSeries(eligible, matched);
    };
    return { overnightHrv: matchNextMorning(hrv), nextMorningSleep: matchNextMorning(sleepScore), readings };
}
