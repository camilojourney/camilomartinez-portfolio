import { sql } from '@/lib/db/db';
import { loadCycleMornings, privateDashboardDataAllowed } from './morning-history';
import { privateSeries, type PrivateSeries } from './private-series';
import { studyFindings } from './study-findings';
import FitnessDashboardClient from './fitness-dashboard-client';
import { trainingMonths, type LoggedWorkout, type TrainingMonth } from '@/components/features/whoop/training-months';
import type { DashboardStrainData } from '@/types/whoop';
import { isMissingDatabaseConfig } from '@/lib/db/db-errors';
import '@/styles/fitness-dashboard.css';

interface StrainRow {
    formatted_date: string;
    strain: number | string | null;
}

interface FitnessDashboardData {
    strainData: DashboardStrainData[];
    trainingMonths: TrainingMonth[];
    /** Present only when the private-data switch is on. */
    privateSeries?: PrivateSeries;
    errorMessage?: string;
}

// This page reads private health data, so it is always rendered on demand:
// never statically cached and served to unauthenticated visitors.
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

function toNumber(value: number | string | null | undefined): number {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : 0;
    }

    if (typeof value === 'string') {
        const parsed = Number.parseFloat(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    return 0;
}

function emptyDashboardData(errorMessage?: string): FitnessDashboardData {
    return { strainData: [], trainingMonths: [], errorMessage };
}

// A missing series must not hide the other independently loaded charts.
function settledRows<T>(result: PromiseSettledResult<{ rows: T[] }>): T[] {
    return result.status === 'fulfilled' ? result.value.rows : [];
}

async function getFitnessDashboardData(): Promise<FitnessDashboardData> {
    try {
        // Use allSettled so a single query failure does not blank the entire dashboard
        const [recentWorkoutsResult, strainDataResult, morningResult] = await Promise.allSettled([
            sql<LoggedWorkout>`
                SELECT start_time, end_time, sport_name, timezone_offset
                FROM whoop_workouts
                WHERE sport_name IN ('running', 'cycling', 'boxing', 'weightlifting', 'weightlifting_msk')
                ORDER BY start_time DESC
                LIMIT 1000;
            `,
            sql<StrainRow>`
                SELECT
                    TO_CHAR(start_time, 'YYYY-MM-DD') AS formatted_date,
                    strain
                FROM whoop_cycles
                WHERE strain IS NOT NULL
                  AND start_time >= NOW() - INTERVAL '2 years'
                ORDER BY start_time ASC
            `,
            loadCycleMornings(),
        ]);

        const recentWorkouts = settledRows(recentWorkoutsResult);
        const strainRows = settledRows(strainDataResult);

        const strainData: DashboardStrainData[] = strainRows.map((row) => ({
            formatted_date: row.formatted_date,
            strain: toNumber(row.strain),
        }));

        return {
            // Recovery, HRV, sleep, the weekly pace and the written findings leave the server only when the switch is on.
            privateSeries: privateDashboardDataAllowed() ? privateSeries(strainData, settledRows(morningResult), studyFindings()) : undefined,
            strainData,
            // The charts need monthly totals only, so the workouts themselves stay on the server.
            trainingMonths: trainingMonths(recentWorkouts),
        };
    } catch (error) {
        if (!isMissingDatabaseConfig(error)) {
            console.error('Error loading fitness dashboard data.');
        }
        return emptyDashboardData('Unable to load dashboard data right now. Please try again later.');
    }
}

export default async function FitnessDashboardPage() {
    const data = await getFitnessDashboardData();
    return <FitnessDashboardClient {...data} />;
}
