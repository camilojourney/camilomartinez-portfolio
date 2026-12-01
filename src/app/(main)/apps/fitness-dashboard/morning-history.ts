import { sql } from '@/lib/db/db';
import { comparisonSeries, dailyMeans, mondayFor, validRecovery, validStrain, type ComparisonSeries } from '@/components/features/whoop/weekly-recovery';
import type { OutcomeKey } from '@/components/features/whoop/strain-outcomes';
import type { SpacingNight } from '@/components/features/whoop/hard-day-spacing';

interface CycleMorning {
    date: string;
    strain: number | null;
    recovery: number | null;
    hrv: number | null;
    pulse: number | null;
    sleepScore?: number | null;
    remMinutes?: number | null;
    /** Whether WHOOP scored the sleep itself; its stages and timing are trusted only then. */
    sleepScored?: boolean | null;
    bedAt?: number | null;
    wakeAt?: number | null;
    cycleStartAt?: number | null;
    cycleEndAt?: number | null;
}

/** The one switch for recovery, HRV, sleep and everything derived from them. Off unless set to 'true'. */
export const privateDashboardDataAllowed = () => process.env.ALLOW_PUBLIC_DASHBOARD_DATA === 'true';

export async function loadCycleMornings(): Promise<{ rows: CycleMorning[] }> {
    if (!privateDashboardDataAllowed()) return { rows: [] };
    // Day is the end of the linked main sleep in its recorded offset, not the upload date.
    // Never mix accounts if this single-owner dashboard's source changes.
    return sql<CycleMorning>`
        SELECT to_char((s.end_time AT TIME ZONE 'UTC') + s.timezone_offset::interval, 'YYYY-MM-DD') AS date,
               c.strain::float8 AS strain, r.recovery_percentage::float8 AS recovery,
               r.hrv_rmssd_ms::float8 AS hrv, r.resting_heart_rate_bpm::float8 AS pulse,
               CASE WHEN s.score_state = 'SCORED' THEN s.sleep_performance_percentage::float8 END AS "sleepScore",
               CASE WHEN s.score_state = 'SCORED' THEN s.total_rem_sleep_time_ms::float8 / 60000 END AS "remMinutes",
               s.score_state = 'SCORED' AS "sleepScored",
               extract(epoch from s.start_time)::float8 AS "bedAt", extract(epoch from s.end_time)::float8 AS "wakeAt",
               extract(epoch from c.start_time)::float8 AS "cycleStartAt", extract(epoch from c.end_time)::float8 AS "cycleEndAt"
        FROM whoop_recovery r
        JOIN whoop_cycles c ON c.id = r.cycle_id AND c.user_id = r.user_id
        JOIN whoop_sleep s ON s.id = r.sleep_id AND s.user_id = r.user_id
        WHERE c.user_id = (SELECT min(user_id) FROM whoop_cycles HAVING count(DISTINCT user_id) = 1)
          AND NOT s.is_nap AND s.end_time IS NOT NULL
          AND s.timezone_offset ~ '^[+-][0-9]{2}:[0-9]{2}$'
          AND r.score_state = 'SCORED' AND c.score_state = 'SCORED'
    `;
}

const finite = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value);

/** Nights whose sleep was scored and whose times are usable, for the hard-day spacing comparison. */
function scoredNights(rows: CycleMorning[]): SpacingNight[] {
    return rows.flatMap(row => {
        const timed = finite(row.bedAt) && finite(row.wakeAt) && row.wakeAt > row.bedAt && finite(row.cycleStartAt);
        if (!row.sleepScored || !timed || !finite(row.strain) || !finite(row.recovery)) return [];
        return [{
            date: row.date, bedAt: row.bedAt!, cycleStartAt: row.cycleStartAt!, cycleEndAt: finite(row.cycleEndAt) ? row.cycleEndAt : null,
            strain: row.strain, recovery: row.recovery, hrv: row.hrv, pulse: row.pulse,
        }];
    });
}

export function cleanMorningHistory(rows: CycleMorning[]) {
    type Field = 'strain' | 'recovery' | 'hrv' | 'sleepScore' | 'remMinutes';
    const byDay = (field: Field, accept: (v: number) => boolean) =>
        dailyMeans(rows.map(row => [row.date, row[field] ?? NaN]), accept);
    const xs = byDay('strain', validStrain);
    const recoveries = byDay('recovery', validRecovery);
    const hrv = byDay('hrv', v => Number.isFinite(v) && v > 0);
    const eligible = new Map([...xs].filter(([date]) => recoveries.has(date)));
    const sleepScore = byDay('sleepScore', v => Number.isFinite(v) && v >= 0 && v <= 100);
    const rem = byDay('remMinutes', v => Number.isFinite(v) && v >= 0);
    // A day's strain meets the reading of the next calendar morning. A missing morning is never bridged,
    // and a morning whose recovery was excluded does not count for any outcome.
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
    const nextMorning: Record<OutcomeKey, ComparisonSeries> = {
        recovery: matchNextMorning(recoveries),
        hrv: matchNextMorning(hrv),
        sleep: matchNextMorning(sleepScore),
        rem: matchNextMorning(rem),
    };
    return { nextMorning, nights: scoredNights(rows) };
}
