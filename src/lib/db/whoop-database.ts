import { sql } from './db';
import type {
    WhoopProfile,
    WhoopCycle,
    WhoopSleep,
    WhoopRecovery,
    WhoopWorkout
} from '@/types/whoop';
import type { WhoopTokens } from '@/lib/services/token-refresh-service';
import type { HabitSleep, HabitWorkout, WeeklyHabits } from '@/lib/services/weekly-habits';

export class WhoopDatabaseService {
    // User operations
    async upsertUser(user: WhoopProfile, db = sql): Promise<void> {
        const userId = parseInt(user.user_id, 10);
        await db`
            INSERT INTO whoop_users (id, email, first_name, last_name, updated_at)
            VALUES (${userId}, ${user.email}, ${user.first_name}, ${user.last_name}, NOW())
            ON CONFLICT (id)
            DO UPDATE SET
                email = EXCLUDED.email,
                first_name = EXCLUDED.first_name,
                last_name = EXCLUDED.last_name,
                updated_at = NOW();
        `;
    }

    // User operations with tokens
    async upsertUserWithTokens(user: WhoopProfile, tokens?: WhoopTokens, db = sql): Promise<void> {
        const userId = parseInt(user.user_id, 10);
        
        if (tokens) {
            await db`
                INSERT INTO whoop_users (
                    id, email, first_name, last_name, 
                    access_token, refresh_token, token_expires_at, updated_at
                )
                VALUES (
                    ${userId}, ${user.email}, ${user.first_name}, ${user.last_name},
                    ${tokens.accessToken}, ${tokens.refreshToken}, ${tokens.expiresAt.toISOString()}, NOW()
                )
                ON CONFLICT (id)
                DO UPDATE SET
                    email = EXCLUDED.email,
                    first_name = EXCLUDED.first_name,
                    last_name = EXCLUDED.last_name,
                    access_token = EXCLUDED.access_token,
                    refresh_token = EXCLUDED.refresh_token,
                    token_expires_at = EXCLUDED.token_expires_at,
                    updated_at = NOW();
            `;
        } else {
            // Just update user info, preserve existing tokens
            await this.upsertUser(user, db);
        }
    }

    // Update tokens only (without profile requirement)
    async updateUserTokens(userId: number, tokens: WhoopTokens, db = sql): Promise<void> {
        await db`
            UPDATE whoop_users 
            SET 
                access_token = ${tokens.accessToken},
                refresh_token = ${tokens.refreshToken},
                token_expires_at = ${tokens.expiresAt.toISOString()},
                updated_at = NOW()
            WHERE id = ${userId}
        `;
    }

    // Get user tokens
    async getUserTokens(userId: number, db = sql): Promise<WhoopTokens | null> {
        const result = await db`
            SELECT access_token, refresh_token, token_expires_at
            FROM whoop_users 
            WHERE id = ${userId} AND refresh_token IS NOT NULL
        `;

        const row = result.rows[0];
        if (!row || !row.access_token) {
            return null;
        }

        return {
            accessToken: row.access_token,
            refreshToken: row.refresh_token,
            expiresAt: new Date(row.token_expires_at),
        };
    }

    // Get all users with tokens (for cron jobs) - use after token refresh
    async getAllUsersWithTokens(db = sql): Promise<Array<{ 
        id: number; 
        email: string; 
        first_name: string; 
        last_name: string;
        access_token?: string;
        refresh_token?: string;
        token_expires_at?: Date;
    }>> {
        const result = await db`
            SELECT id, email, first_name, last_name, access_token, refresh_token, token_expires_at
            FROM whoop_users 
            WHERE refresh_token IS NOT NULL
            ORDER BY id
        `;

        return result.rows.map(row => ({
            id: row.id,
            email: row.email,
            first_name: row.first_name,
            last_name: row.last_name,
            access_token: row.access_token,
            refresh_token: row.refresh_token,
            token_expires_at: row.token_expires_at ? new Date(row.token_expires_at) : undefined,
        }));
    }

    // Cycle operations
    async upsertCycle(cycle: WhoopCycle, db = sql): Promise<void> {
        if (!cycle.score) {
            console.warn(`Skipping cycle ${cycle.id} due to missing score data.`);
            return;
        }
        await db`
            INSERT INTO whoop_cycles (
                id, user_id, start_time, end_time, timezone_offset,
                score_state, strain, kilojoule, avg_heart_rate_bpm, max_heart_rate_bpm,
                created_at, updated_at
            )
            VALUES (
                ${cycle.id}, ${cycle.user_id}, ${cycle.start}, ${cycle.end},
                ${cycle.timezone_offset}, ${cycle.score_state}, ${cycle.score.strain},
                ${cycle.score.kilojoule}, ${cycle.score.average_heart_rate}, ${cycle.score.max_heart_rate},
                ${cycle.created_at}, ${cycle.updated_at}
            )
            ON CONFLICT (id)
            DO UPDATE SET
                start_time = EXCLUDED.start_time,
                end_time = EXCLUDED.end_time,
                timezone_offset = EXCLUDED.timezone_offset,
                score_state = EXCLUDED.score_state,
                strain = EXCLUDED.strain,
                kilojoule = EXCLUDED.kilojoule,
                avg_heart_rate_bpm = EXCLUDED.avg_heart_rate_bpm,
                max_heart_rate_bpm = EXCLUDED.max_heart_rate_bpm,
                updated_at = EXCLUDED.updated_at;
        `;
    }

    // Sleep operations
    async upsertSleep(sleep: WhoopSleep, cycleId?: number, db = sql): Promise<void> {
        const hasScore = sleep.score && sleep.score_state === "SCORED";
        const stage = hasScore ? sleep.score?.stage_summary : null;
        const needed = hasScore ? sleep.score?.sleep_needed : null;

        // Map API field names (_milli) to database field names (_ms)
        // The API returns fields like "total_in_bed_time_milli" but our database expects "total_in_bed_time_ms"
        const stageData = stage ? {
            total_in_bed_time_ms: (stage as any)?.total_in_bed_time_milli ?? stage?.total_in_bed_time_ms,
            total_awake_time_ms: (stage as any)?.total_awake_time_milli ?? stage?.total_awake_time_ms,
            total_no_data_time_ms: (stage as any)?.total_no_data_time_milli ?? stage?.total_no_data_time_ms,
            total_light_sleep_time_ms: (stage as any)?.total_light_sleep_time_milli ?? stage?.total_light_sleep_time_ms,
            total_slow_wave_sleep_time_ms: (stage as any)?.total_slow_wave_sleep_time_milli ?? stage?.total_slow_wave_sleep_time_ms,
            total_rem_sleep_time_ms: (stage as any)?.total_rem_sleep_time_milli ?? stage?.total_rem_sleep_time_ms,
            sleep_cycle_count: stage?.sleep_cycle_count,
            disturbance_count: stage?.disturbance_count
        } : null;

        const neededData = needed ? {
            baseline_ms: (needed as any)?.baseline_milli ?? needed?.baseline_ms,
            need_from_sleep_debt_ms: (needed as any)?.need_from_sleep_debt_milli ?? needed?.need_from_sleep_debt_ms,
            need_from_recent_strain_ms: (needed as any)?.need_from_recent_strain_milli ?? needed?.need_from_recent_strain_ms,
            need_from_recent_nap_ms: (needed as any)?.need_from_recent_nap_milli ?? needed?.need_from_recent_nap_ms
        } : null;

        await db`
            INSERT INTO whoop_sleep (
                id, v1_id, user_id, cycle_id, start_time, end_time, timezone_offset,
                is_nap, score_state,
                sleep_performance_percentage, respiratory_rate,
                sleep_consistency_percentage, sleep_efficiency_percentage,
                total_in_bed_time_ms, total_awake_time_ms, total_no_data_time_ms,
                total_light_sleep_time_ms, total_slow_wave_sleep_time_ms,
                total_rem_sleep_time_ms, sleep_cycle_count, disturbance_count,
                baseline_ms, need_from_sleep_debt_ms,
                need_from_recent_strain_ms, need_from_recent_nap_ms,
                created_at, updated_at
            )
            VALUES (
                ${sleep.id},
                ${sleep.v1_id ?? null},
                ${sleep.user_id},
                ${cycleId ?? null},
                ${sleep.start},
                ${sleep.end},
                ${sleep.timezone_offset},
                ${sleep.nap},
                ${sleep.score_state},
                ${hasScore ? sleep.score?.sleep_performance_percentage ?? null : null},
                ${hasScore ? sleep.score?.respiratory_rate ?? null : null},
                ${hasScore ? sleep.score?.sleep_consistency_percentage ?? null : null},
                ${hasScore ? sleep.score?.sleep_efficiency_percentage ?? null : null},
                ${stageData?.total_in_bed_time_ms ?? null},
                ${stageData?.total_awake_time_ms ?? null},
                ${stageData?.total_no_data_time_ms ?? null},
                ${stageData?.total_light_sleep_time_ms ?? null},
                ${stageData?.total_slow_wave_sleep_time_ms ?? null},
                ${stageData?.total_rem_sleep_time_ms ?? null},
                ${stageData?.sleep_cycle_count ?? null},
                ${stageData?.disturbance_count ?? null},
                ${neededData?.baseline_ms ?? null},
                ${neededData?.need_from_sleep_debt_ms ?? null},
                ${neededData?.need_from_recent_strain_ms ?? null},
                ${neededData?.need_from_recent_nap_ms ?? null},
                ${sleep.created_at},
                ${sleep.updated_at}
            )
            ON CONFLICT (id)
            DO UPDATE SET
                v1_id = EXCLUDED.v1_id,
                cycle_id = EXCLUDED.cycle_id,
                start_time = EXCLUDED.start_time,
                end_time = EXCLUDED.end_time,
                timezone_offset = EXCLUDED.timezone_offset,
                is_nap = EXCLUDED.is_nap,
                score_state = EXCLUDED.score_state,
                sleep_performance_percentage = EXCLUDED.sleep_performance_percentage,
                respiratory_rate = EXCLUDED.respiratory_rate,
                sleep_consistency_percentage = EXCLUDED.sleep_consistency_percentage,
                sleep_efficiency_percentage = EXCLUDED.sleep_efficiency_percentage,
                total_in_bed_time_ms = EXCLUDED.total_in_bed_time_ms,
                total_awake_time_ms = EXCLUDED.total_awake_time_ms,
                total_no_data_time_ms = EXCLUDED.total_no_data_time_ms,
                total_light_sleep_time_ms = EXCLUDED.total_light_sleep_time_ms,
                total_slow_wave_sleep_time_ms = EXCLUDED.total_slow_wave_sleep_time_ms,
                total_rem_sleep_time_ms = EXCLUDED.total_rem_sleep_time_ms,
                sleep_cycle_count = EXCLUDED.sleep_cycle_count,
                disturbance_count = EXCLUDED.disturbance_count,
                baseline_ms = EXCLUDED.baseline_ms,
                need_from_sleep_debt_ms = EXCLUDED.need_from_sleep_debt_ms,
                need_from_recent_strain_ms = EXCLUDED.need_from_recent_strain_ms,
                need_from_recent_nap_ms = EXCLUDED.need_from_recent_nap_ms,
                updated_at = EXCLUDED.updated_at;
        `;
    }

    // Recovery operations
    async upsertRecovery(recovery: WhoopRecovery, db = sql): Promise<void> {
        if (!recovery.score) {
            console.warn(`Skipping recovery for cycle ${recovery.cycle_id} - no score data`);
            return;
        }

        // Map API field names (_milli) to database field names (_ms)
        // The API returns "hrv_rmssd_milli" but our database expects "hrv_rmssd_ms"
        const hrvValue = (recovery.score as any)?.hrv_rmssd_milli ?? recovery.score?.hrv_rmssd_ms ?? null;

        await db`
            INSERT INTO whoop_recovery (
                cycle_id, sleep_id, user_id, score_state, recovery_percentage,
                resting_heart_rate_bpm, hrv_rmssd_ms, spo2_percentage, skin_temp_celsius,
                created_at, updated_at
            )
            VALUES (
                ${recovery.cycle_id}, ${recovery.sleep_id}, ${recovery.user_id},
                ${recovery.score_state}, ${recovery.score.recovery_score || null},
                ${recovery.score.resting_heart_rate || null}, ${hrvValue},
                ${recovery.score.spo2_percentage || null}, ${recovery.score.skin_temp_celsius || null},
                ${recovery.created_at}, ${recovery.updated_at}
            )
            ON CONFLICT (cycle_id)
            DO UPDATE SET
                sleep_id = EXCLUDED.sleep_id,
                score_state = EXCLUDED.score_state,
                recovery_percentage = EXCLUDED.recovery_percentage,
                resting_heart_rate_bpm = EXCLUDED.resting_heart_rate_bpm,
                hrv_rmssd_ms = EXCLUDED.hrv_rmssd_ms,
                spo2_percentage = EXCLUDED.spo2_percentage,
                skin_temp_celsius = EXCLUDED.skin_temp_celsius,
                updated_at = EXCLUDED.updated_at;
        `;
    }

    // Workout operations
    async upsertWorkout(workout: WhoopWorkout, db = sql): Promise<void> {
        await db`
            INSERT INTO whoop_workouts (
                id, v1_id, user_id, start_time, end_time, timezone_offset, sport_id, sport_name,
                score_state, strain, avg_heart_rate_bpm, max_heart_rate_bpm, kilojoule,
                distance_meters, altitude_gain_meter, altitude_change_meter,
                hr_zone_0_ms, hr_zone_1_ms, hr_zone_2_ms, hr_zone_3_ms,
                hr_zone_4_ms, hr_zone_5_ms, created_at, updated_at
            )
            VALUES (
                ${workout.id},
                ${workout.v1_id ?? null},
                ${workout.user_id},
                ${workout.start},
                ${workout.end},
                ${workout.timezone_offset},
                ${workout.sport_id},
                ${workout.sport_name ?? null},
                ${workout.score_state},
                ${workout.score?.strain ?? null},
                ${workout.score?.average_heart_rate ?? null},
                ${workout.score?.max_heart_rate ?? null},
                ${workout.score?.kilojoule ?? null},
                ${workout.score?.distance_meter ?? null},
                ${workout.score?.altitude_gain_meter ?? null},
                ${workout.score?.altitude_change_meter ?? null},
                ${workout.score?.zone_durations?.zone_zero_milli ?? null},
                ${workout.score?.zone_durations?.zone_one_milli ?? null},
                ${workout.score?.zone_durations?.zone_two_milli ?? null},
                ${workout.score?.zone_durations?.zone_three_milli ?? null},
                ${workout.score?.zone_durations?.zone_four_milli ?? null},
                ${workout.score?.zone_durations?.zone_five_milli ?? null},
                ${workout.created_at},
                ${workout.updated_at}
            )
            ON CONFLICT (id) DO UPDATE SET
                start_time = EXCLUDED.start_time,
                end_time = EXCLUDED.end_time,
                timezone_offset = EXCLUDED.timezone_offset,
                sport_name = EXCLUDED.sport_name,
                score_state = EXCLUDED.score_state,
                strain = EXCLUDED.strain,
                avg_heart_rate_bpm = EXCLUDED.avg_heart_rate_bpm,
                max_heart_rate_bpm = EXCLUDED.max_heart_rate_bpm,
                kilojoule = EXCLUDED.kilojoule,
                distance_meters = EXCLUDED.distance_meters,
                altitude_gain_meter = EXCLUDED.altitude_gain_meter,
                altitude_change_meter = EXCLUDED.altitude_change_meter,
                hr_zone_0_ms = EXCLUDED.hr_zone_0_ms,
                hr_zone_1_ms = EXCLUDED.hr_zone_1_ms,
                hr_zone_2_ms = EXCLUDED.hr_zone_2_ms,
                hr_zone_3_ms = EXCLUDED.hr_zone_3_ms,
                hr_zone_4_ms = EXCLUDED.hr_zone_4_ms,
                hr_zone_5_ms = EXCLUDED.hr_zone_5_ms,
                updated_at = EXCLUDED.updated_at;
        `;
    }

    // Bulk operations for efficiency using transactions
    async upsertSleeps(sleeps: WhoopSleep[], cycleMap?: Map<string, number>): Promise<void> {
        if (sleeps.length === 0) return;
        // Process each sleep individually to avoid transaction complexity
        for (const sleep of sleeps) {
            // Try to find cycle_id from the map if provided
            const cycleId = cycleMap?.get(sleep.id);
            await this.upsertSleep(sleep, cycleId);
        }
    }

    async upsertCycles(cycles: WhoopCycle[]): Promise<void> {
        if (cycles.length === 0) return;
        // Process each cycle individually to avoid transaction complexity
        for (const cycle of cycles) {
            await this.upsertCycle(cycle);
        }
    }

    async upsertRecoveries(recoveries: WhoopRecovery[]): Promise<{ newRecoveryCount: number; errors: string[] }> {
        if (recoveries.length === 0) return { newRecoveryCount: 0, errors: [] };
        
        let newCount = 0;
        const errors: string[] = [];
        
        // Process each recovery individually to avoid transaction complexity
        for (const recovery of recoveries) {
            try {
                await this.upsertRecovery(recovery);
                newCount++;
            } catch (error) {
                const errorMsg = `Recovery for cycle ${recovery.cycle_id} failed, likely references a missing sleep_id: ${recovery.sleep_id}`;
                errors.push(errorMsg);
                console.warn(errorMsg);
            }
        }
        
        return { newRecoveryCount: newCount, errors };
    }

    async upsertWorkouts(workouts: WhoopWorkout[]): Promise<void> {
        if (workouts.length === 0) return;
        // Process each workout individually to avoid transaction complexity
        for (const workout of workouts) {
            await this.upsertWorkout(workout);
        }
    }

    /** The Sunday that starts the newest weekly habits row, as YYYY-MM-DD. */
    async getLatestHabitsWeek(db = sql): Promise<string | null> {
        const result = await db`SELECT TO_CHAR(MAX(week_start_date), 'YYYY-MM-DD') AS week FROM weekly_habits_summary;`;
        return result.rows[0]?.week ?? null;
    }

    /** Every stored week of habits, oldest first, with dates as written (YYYY-MM-DD) in any server time zone. */
    async getWeeklyHabits(db = sql): Promise<WeeklyHabits[]> {
        const result = await db`
            SELECT
                TO_CHAR(week_start_date, 'YYYY-MM-DD') AS week_start,
                TO_CHAR(week_end_date, 'YYYY-MM-DD') AS week_end,
                meditation_count, workout_count,
                avg_wake_hour, std_wake_hour, avg_workout_hour, std_workout_hour,
                avg_sleep_start_hour, std_sleep_start_hour
            FROM weekly_habits_summary
            ORDER BY week_start_date ASC;
        `;
        // Postgres hands numeric columns back as strings; a missing value stays missing.
        const hours = (value: unknown) => (value === null || value === undefined || Number.isNaN(Number(value)) ? null : Number(value));
        return result.rows.map((row) => ({
            weekStart: String(row.week_start ?? ''),
            weekEnd: String(row.week_end ?? ''),
            meditationCount: Number(row.meditation_count) || 0,
            trainingDays: Number(row.workout_count) || 0,
            avgWakeHour: hours(row.avg_wake_hour),
            stdWakeHour: hours(row.std_wake_hour),
            avgWorkoutHour: hours(row.avg_workout_hour),
            stdWorkoutHour: hours(row.std_workout_hour),
            avgSleepStartHour: hours(row.avg_sleep_start_hour),
            stdSleepStartHour: hours(row.std_sleep_start_hour),
        }));
    }

    /** Workouts and nights' sleeps from the day before `fromDay` (YYYY-MM-DD) on, which covers any time zone. */
    async getHabitRecords(fromDay: string, db = sql): Promise<{ workouts: HabitWorkout[]; sleeps: HabitSleep[] }> {
        const workouts = await db`
            SELECT start_time, timezone_offset, sport_name
            FROM whoop_workouts
            WHERE start_time >= ${fromDay}::date - INTERVAL '1 day' AND timezone_offset IS NOT NULL;
        `;
        const sleeps = await db`
            SELECT start_time, end_time, timezone_offset
            FROM whoop_sleep
            WHERE is_nap = false AND end_time >= ${fromDay}::date - INTERVAL '1 day'
              AND start_time IS NOT NULL AND timezone_offset IS NOT NULL;
        `;
        return {
            workouts: workouts.rows.map((row) => ({ start: row.start_time, timezoneOffset: row.timezone_offset, sport: row.sport_name ?? '' })),
            sleeps: sleeps.rows.map((row) => ({ start: row.start_time, end: row.end_time, timezoneOffset: row.timezone_offset })),
        };
    }

    async upsertWeeklyHabits(weeks: WeeklyHabits[], db = sql): Promise<void> {
        for (const week of weeks) {
            await db`
                INSERT INTO weekly_habits_summary (
                    week_start_date, week_end_date, meditation_count, workout_count,
                    avg_wake_hour, std_wake_hour, avg_workout_hour, std_workout_hour,
                    avg_sleep_start_hour, std_sleep_start_hour, updated_at
                )
                VALUES (
                    ${week.weekStart}, ${week.weekEnd}, ${week.meditationCount}, ${week.trainingDays},
                    ${week.avgWakeHour}, ${week.stdWakeHour}, ${week.avgWorkoutHour}, ${week.stdWorkoutHour},
                    ${week.avgSleepStartHour}, ${week.stdSleepStartHour}, NOW()
                )
                ON CONFLICT (week_start_date)
                DO UPDATE SET
                    meditation_count = EXCLUDED.meditation_count,
                    workout_count = EXCLUDED.workout_count,
                    avg_wake_hour = EXCLUDED.avg_wake_hour,
                    std_wake_hour = EXCLUDED.std_wake_hour,
                    avg_workout_hour = EXCLUDED.avg_workout_hour,
                    std_workout_hour = EXCLUDED.std_workout_hour,
                    avg_sleep_start_hour = EXCLUDED.avg_sleep_start_hour,
                    std_sleep_start_hour = EXCLUDED.std_sleep_start_hour,
                    updated_at = NOW();
            `;
        }
    }

    // When WHOOP created the newest recovery stored for this user. The daily fetch
    // stores recoveries last, so it resumes from this point after a missed run.
    async getLatestRecoveryDate(userId: number, db = sql): Promise<Date | null> {
        const result = await db`
            SELECT MAX(created_at) as latest_date
            FROM whoop_recovery
            WHERE user_id = ${userId};
        `;
        return result.rows[0]?.latest_date ? new Date(result.rows[0].latest_date) : null;
    }

    // Method to update the cycle_id in sleep records using the recovery data
    async updateSleepCycleRelationships(recoveries: WhoopRecovery[]): Promise<void> {
        console.log(`Updating cycle relationships for ${recoveries.length} recovery records...`);

        // Process in batches to avoid overwhelming the database
        const batchSize = 50;
        for (let i = 0; i < recoveries.length; i += batchSize) {
            const batch = recoveries.slice(i, i + batchSize);

            // Filter out records with missing sleep_id or cycle_id
            const validRecords = batch.filter(r => r.sleep_id && r.cycle_id);

            if (validRecords.length === 0) continue;

            // Build an array of objects for the update operation
            const updateData = validRecords.map(r => ({
                sleep_id: r.sleep_id,
                cycle_id: r.cycle_id
            }));

            // Update each relationship
            try {
                for (const data of updateData) {
                    await sql`
                        UPDATE whoop_sleep
                        SET cycle_id = ${data.cycle_id}
                        WHERE id = ${data.sleep_id}
                        AND (cycle_id IS NULL OR cycle_id != ${data.cycle_id});
                    `;
                }
                console.log(`✅ Updated relationships for batch of ${validRecords.length} records`);
            } catch (error) {
                console.error('❌ Error updating sleep-cycle relationships:', error);
                throw error;
            }
        }
    }
}
