import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { admit, readStatus, readUsage, settle } from '../accounting';
import { readWeeklyView, weeklySummaries } from '../charts';
import { ADDRESS_LIMITS, VISITOR_LIMITS, WARNING_PERCENT, WEEKLY_BUDGET_MICRO_USD, costMicroUsd, windows, worstCaseMicroUsd } from '../policy';

/**
 * The ledger, the weekly view and the restricted role on a real Postgres, using the statements
 * migration 0020 applies. Locking, constraints and grants cannot be shown with a fake.
 *
 * Runs only when CHAT_TEST_DATABASE_URL names a local Postgres that may create roles, for example:
 *   docker run --rm -e POSTGRES_PASSWORD=localtest -p 127.0.0.1:55432:5432 postgres:16-alpine
 *   CHAT_TEST_DATABASE_URL=postgresql://postgres:localtest@127.0.0.1:55432/postgres pnpm test:run
 * It works in a schema of its own and removes it afterwards. The tables the view reads are
 * stand-ins holding made-up values, with the columns the site's own queries use.
 */

const ADMIN_URL = process.env.CHAT_TEST_DATABASE_URL;
const MODEL = 'openai/gpt-oss-20b';
const RESERVE = worstCaseMicroUsd(MODEL);

const schema = `chat_test_${randomBytes(6).toString('hex')}`;
const login = `${schema}_login`;
const LOGIN_PASSWORD = 'local-test-only';

const SOURCE_TABLES = `
  CREATE TABLE whoop_users (id BIGINT PRIMARY KEY);
  CREATE TABLE whoop_cycles (id BIGINT PRIMARY KEY, user_id BIGINT NOT NULL, start_time TIMESTAMPTZ, strain NUMERIC(8, 6));
  CREATE TABLE whoop_recovery (cycle_id BIGINT PRIMARY KEY, user_id BIGINT NOT NULL, recovery_percentage NUMERIC, hrv_rmssd_ms NUMERIC);
  CREATE TABLE whoop_workouts (
    id TEXT PRIMARY KEY, user_id BIGINT NOT NULL, start_time TIMESTAMPTZ, end_time TIMESTAMPTZ,
    timezone_offset VARCHAR(10), sport_name VARCHAR(100)
  );
  CREATE TABLE weekly_habits_summary (
    week_start_date DATE PRIMARY KEY, week_end_date DATE NOT NULL, meditation_count INTEGER DEFAULT 0,
    workout_count INTEGER DEFAULT 0, avg_wake_hour NUMERIC(4, 2), avg_workout_hour NUMERIC(4, 2), avg_sleep_start_hour NUMERIC(4, 2),
    std_wake_hour NUMERIC(4, 2), std_workout_hour NUMERIC(4, 2), std_sleep_start_hour NUMERIC(4, 2)
  );`;

/** Someone asking: visitor n, behind address n unless another is given. */
const asker = (visitor: number, address = visitor) => ({ visitorKey: `visitor-${visitor}`, addressKey: `address-${address}` });

describe.skipIf(!ADMIN_URL)('the ledger on a real Postgres', { timeout: 30_000 }, () => {
  let admin: Pool;
  /** The connection the site would use: a login that holds only the portfolio_chat role. */
  let site: Pool;

  const one = async (text: string, values: unknown[] = []) => (await admin.query(text, values)).rows[0] as Record<string, unknown>;
  const thisWeek = async () => windows(new Date(String((await one('SELECT now() AS now')).now))).week;
  const week = async () => {
    const row = await one('SELECT spent_micro_usd, reserved_micro_usd FROM chat_budget_weeks');
    return { spent: Number(row.spent_micro_usd), reserved: Number(row.reserved_micro_usd) };
  };
  const seedWeek = async (spentMicroUsd: number) => {
    await admin.query('INSERT INTO chat_budget_weeks (week_start, spent_micro_usd) VALUES ($1, $2)', [await thisWeek(), spentMicroUsd]);
  };
  /** The per-minute limit would stop a test that needs many questions from one visitor. */
  const forgetTheMinute = () => admin.query("DELETE FROM chat_quota_windows WHERE key LIKE 'visitor-minute:%'");

  beforeAll(async () => {
    const url = new URL(ADMIN_URL!);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
      throw new Error('CHAT_TEST_DATABASE_URL must name a local database: this test creates and drops a schema and a role.');
    }
    const options = `-c search_path=${schema}`;
    admin = new Pool({ connectionString: ADMIN_URL, options, max: 4 });
    const setup = new Pool({ connectionString: ADMIN_URL, max: 1 });
    try {
      await setup.query(`CREATE SCHEMA ${schema}`);
      await admin.query(SOURCE_TABLES);
      await admin.query(readFileSync(resolve(process.cwd(), 'backend/alembic/sql/0020_public_chat.sql'), 'utf8'));
      await admin.query(`GRANT USAGE ON SCHEMA ${schema} TO portfolio_chat`);
      await admin.query(`CREATE ROLE ${login} LOGIN PASSWORD '${LOGIN_PASSWORD}' IN ROLE portfolio_chat`);
    } finally {
      await setup.end();
    }
    url.username = login;
    url.password = LOGIN_PASSWORD;
    site = new Pool({ connectionString: url.toString(), options, max: 20 });
  });

  afterAll(async () => {
    await site?.end();
    await admin?.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin?.query(`DROP ROLE ${login}`);
    await admin?.end();
  });

  beforeEach(async () => {
    await admin.query('TRUNCATE chat_budget_alerts, chat_quota_windows, chat_reservations, chat_budget_weeks');
  });

  describe('admitting a call', () => {
    it('sets aside the most the call can cost and counts the question', async () => {
      const admission = await admit(site, asker(1), MODEL);

      expect(admission).toMatchObject({ admitted: true, quota: { remainingDay: VISITOR_LIMITS.perDay - 1, remainingWeek: VISITOR_LIMITS.perWeek - 1 } });
      expect(await week()).toEqual({ spent: 0, reserved: RESERVE });
      const reservation = await one('SELECT model, reserved_micro_usd, actual_micro_usd FROM chat_reservations');
      expect(reservation).toEqual({ model: MODEL, reserved_micro_usd: String(RESERVE), actual_micro_usd: null });
    });

    it('writes nothing for a model with no price', async () => {
      await expect(admit(site, asker(1), 'gpt-4o-mini')).rejects.toThrow('unpriced_model');
      expect((await admin.query('SELECT 1 FROM chat_budget_weeks UNION ALL SELECT 1 FROM chat_reservations UNION ALL SELECT 1 FROM chat_quota_windows')).rows).toEqual([]);
    });

    it('stores no trace of who asked beyond the hashed keys it was given', async () => {
      await admit(site, asker(1), MODEL);
      const stored = JSON.stringify((await admin.query('SELECT * FROM chat_reservations')).rows) + JSON.stringify((await admin.query('SELECT * FROM chat_budget_weeks')).rows);
      expect(stored).not.toContain('visitor-1');
      expect(stored).not.toContain('address-1');
    });
  });

  describe('the weekly budget', () => {
    it('admits exactly as many of 100 simultaneous questions as the budget can cover', async () => {
      const fits = Math.floor(WEEKLY_BUDGET_MICRO_USD / RESERVE);
      expect(fits).toBeLessThan(100);

      const results = await Promise.all(Array.from({ length: 100 }, (_, n) => admit(site, asker(n), MODEL)));

      expect(results.filter(result => result.admitted)).toHaveLength(fits);
      const refused = results.filter(result => !result.admitted);
      expect(refused.every(result => !result.admitted && result.reason === 'weekly_budget')).toBe(true);
      expect(await week()).toEqual({ spent: 0, reserved: fits * RESERVE });
      expect(Number((await one('SELECT count(*) AS n FROM chat_reservations')).n)).toBe(fits);
    });

    it('admits one of 100 simultaneous questions when there is room for one', async () => {
      await seedWeek(WEEKLY_BUDGET_MICRO_USD - RESERVE);

      const results = await Promise.all(Array.from({ length: 100 }, (_, n) => admit(site, asker(n), MODEL)));

      expect(results.filter(result => result.admitted)).toHaveLength(1);
      expect(await week()).toEqual({ spent: WEEKLY_BUDGET_MICRO_USD - RESERVE, reserved: RESERVE });
    });

    it('refuses a question that would pass the cap by one micro-dollar, and says when the week ends', async () => {
      await seedWeek(WEEKLY_BUDGET_MICRO_USD - RESERVE + 1);

      const refused = await admit(site, asker(1), MODEL);

      expect(refused).toMatchObject({ admitted: false, reason: 'weekly_budget', resetAt: windows(await thisWeek()).weekEnd.toISOString() });
      expect((await week()).reserved).toBe(0);
      // A refused question is not counted against the visitor.
      expect(refused.quota).toMatchObject({ remainingDay: VISITOR_LIMITS.perDay, remainingWeek: VISITOR_LIMITS.perWeek });
    });

    it('does not let a new visitor or address around the budget', async () => {
      await seedWeek(WEEKLY_BUDGET_MICRO_USD);
      for (const n of [1, 2, 3]) expect(await admit(site, asker(n), MODEL)).toMatchObject({ admitted: false, reason: 'weekly_budget' });
    });

    it('starts each week with the full budget: last week\'s spending does not carry over', async () => {
      const lastWeek = new Date((await thisWeek()).getTime() - 7 * 86_400_000);
      await admin.query('INSERT INTO chat_budget_weeks (week_start, spent_micro_usd) VALUES ($1, $2)', [lastWeek, WEEKLY_BUDGET_MICRO_USD]);

      expect((await admit(site, asker(1), MODEL)).admitted).toBe(true);
      const rows = (await admin.query('SELECT spent_micro_usd, reserved_micro_usd FROM chat_budget_weeks ORDER BY week_start')).rows;
      expect(rows).toEqual([
        { spent_micro_usd: String(WEEKLY_BUDGET_MICRO_USD), reserved_micro_usd: '0' },
        { spent_micro_usd: '0', reserved_micro_usd: String(RESERVE) },
      ]);
    });

    it('is enforced by the database itself, at the same amount as the site', async () => {
      await seedWeek(0);
      await admin.query('UPDATE chat_budget_weeks SET spent_micro_usd = $1', [WEEKLY_BUDGET_MICRO_USD]);
      await expect(admin.query('UPDATE chat_budget_weeks SET spent_micro_usd = $1', [WEEKLY_BUDGET_MICRO_USD + 1])).rejects.toThrow(/chat_weekly_cap/);
      await expect(admin.query('UPDATE chat_budget_weeks SET reserved_micro_usd = 1')).rejects.toThrow(/chat_weekly_cap/);
    });
  });

  describe('settling a call', () => {
    const admitted = async () => {
      const admission = await admit(site, asker(1), MODEL);
      if (!admission.admitted) throw new Error('not admitted');
      return admission.reservationId;
    };

    it('replaces the reservation with what the provider reported', async () => {
      const id = await admitted();
      await settle(site, id, { promptTokens: 3_000, completionTokens: 400 });

      const cost = costMicroUsd(MODEL, 3_000, 400);
      expect(await week()).toEqual({ spent: cost, reserved: 0 });
      expect(await one('SELECT actual_micro_usd, prompt_tokens, completion_tokens, settled_at IS NOT NULL AS settled FROM chat_reservations'))
        .toEqual({ actual_micro_usd: String(cost), prompt_tokens: 3_000, completion_tokens: 400, settled: true });
    });

    it('changes nothing when the same call is settled twice, even with other numbers', async () => {
      const id = await admitted();
      await settle(site, id, { promptTokens: 3_000, completionTokens: 400 });
      await Promise.all(Array.from({ length: 10 }, () => settle(site, id, { promptTokens: 9_000, completionTokens: 900 })));
      expect(await week()).toEqual({ spent: costMicroUsd(MODEL, 3_000, 400), reserved: 0 });
    });

    it('keeps the whole reservation when the reported usage is not possible', async () => {
      const id = await admitted();
      for (const usage of [{ promptTokens: 200_000, completionTokens: 1 }, { promptTokens: -1, completionTokens: 1 }, { promptTokens: 1.5, completionTokens: 1 }]) {
        await expect(settle(site, id, usage)).rejects.toThrow('implausible_usage');
      }
      expect(await week()).toEqual({ spent: 0, reserved: RESERVE });
    });

    it('refuses a reservation it never made', async () => {
      await admitted();
      await expect(settle(site, randomUUID(), { promptTokens: 1, completionTokens: 1 })).rejects.toThrow('reservation_missing');
      expect(await week()).toEqual({ spent: 0, reserved: RESERVE });
    });

    it('leaves an unsettled call counted in full, so the next question sees less budget', async () => {
      // Room for two reservations and the real cost of one answer, to the micro-dollar.
      const cost = costMicroUsd(MODEL, 3_000, 400);
      await seedWeek(WEEKLY_BUDGET_MICRO_USD - 2 * RESERVE - cost);
      await admitted();
      const second = await admit(site, asker(2), MODEL);
      expect(second.admitted).toBe(true);
      expect(await admit(site, asker(3), MODEL)).toMatchObject({ admitted: false, reason: 'weekly_budget' });
      // Settling one call gives back all but its real cost, and exactly one more question fits.
      if (second.admitted) await settle(site, second.reservationId, { promptTokens: 3_000, completionTokens: 400 });
      expect((await admit(site, asker(3), MODEL)).admitted).toBe(true);
      expect(await week()).toEqual({ spent: WEEKLY_BUDGET_MICRO_USD - 2 * RESERVE, reserved: 2 * RESERVE });
      expect(await admit(site, asker(4), MODEL)).toMatchObject({ admitted: false, reason: 'weekly_budget' });
    });
  });

  describe('each visitor\'s allowance', () => {
    it(`allows ${VISITOR_LIMITS.perMinute} questions a minute`, async () => {
      // Repeat if the clock passed a minute boundary part-way, which would start a new count.
      for (;;) {
        await admin.query('TRUNCATE chat_quota_windows, chat_reservations, chat_budget_weeks CASCADE');
        const before = String((await one("SELECT date_trunc('minute', now()) AS minute")).minute);
        const results = [];
        for (let n = 0; n <= VISITOR_LIMITS.perMinute; n += 1) results.push(await admit(site, asker(1), MODEL));
        if (String((await one("SELECT date_trunc('minute', now()) AS minute")).minute) !== before) continue;

        expect(results.slice(0, VISITOR_LIMITS.perMinute).every(result => result.admitted)).toBe(true);
        const refused = results.at(-1)!;
        expect(refused).toMatchObject({ admitted: false, reason: 'minute_limit' });
        if (!refused.admitted) expect(Date.parse(refused.resetAt) - Date.parse(before)).toBe(60_000);
        // The refused question cost nothing and was not counted.
        expect((await week()).reserved).toBe(VISITOR_LIMITS.perMinute * RESERVE);
        expect(refused.quota.remainingDay).toBe(VISITOR_LIMITS.perDay - VISITOR_LIMITS.perMinute);
        return;
      }
    });

    it(`allows ${VISITOR_LIMITS.perDay} questions a day and counts them down`, async () => {
      const left: number[] = [];
      for (let n = 0; n < VISITOR_LIMITS.perDay; n += 1) {
        const admission = await admit(site, asker(1), MODEL);
        expect(admission.admitted).toBe(true);
        left.push(admission.quota.remainingDay);
        await forgetTheMinute();
      }
      expect(left).toEqual(Array.from({ length: VISITOR_LIMITS.perDay }, (_, n) => VISITOR_LIMITS.perDay - 1 - n));

      const refused = await admit(site, asker(1), MODEL);
      const today = windows(new Date(String((await one('SELECT now() AS now')).now)));
      expect(refused).toMatchObject({ admitted: false, reason: 'daily_limit', resetAt: today.dayEnd.toISOString() });
      expect(refused.quota).toMatchObject({ remainingDay: 0, remainingWeek: VISITOR_LIMITS.perWeek - VISITOR_LIMITS.perDay, dayReset: today.dayEnd.toISOString(), weekReset: today.weekEnd.toISOString() });
      // Another visitor is not affected.
      expect((await admit(site, asker(2), MODEL)).admitted).toBe(true);
    });

    it(`allows ${VISITOR_LIMITS.perWeek} questions a week across days`, async () => {
      const now = new Date(String((await one('SELECT now() AS now')).now));
      const { week: weekStart, weekEnd } = windows(now);
      // Stand in for earlier days of this week: the week's count is nearly used, today's is not.
      await admin.query('INSERT INTO chat_quota_windows (key, ends_at, count) VALUES ($1, $2, $3)',
        [`visitor-week:visitor-1:${weekStart.toISOString()}`, weekEnd, VISITOR_LIMITS.perWeek - 1]);

      expect(await admit(site, asker(1), MODEL)).toMatchObject({ admitted: true, quota: { remainingWeek: 0, remainingDay: VISITOR_LIMITS.perDay - 1 } });
      await forgetTheMinute();
      expect(await admit(site, asker(1), MODEL)).toMatchObject({ admitted: false, reason: 'weekly_limit', resetAt: weekEnd.toISOString() });
    });

    it(`stops a visitor who keeps clearing their cookie at ${ADDRESS_LIMITS.perDay} questions a day from one address`, async () => {
      for (let n = 0; n < ADDRESS_LIMITS.perDay; n += 1) expect((await admit(site, asker(n, 7), MODEL)).admitted).toBe(true);
      expect(await admit(site, asker(999, 7), MODEL)).toMatchObject({ admitted: false, reason: 'address_limit' });
      expect((await admit(site, asker(999, 8), MODEL)).admitted).toBe(true);
    });

    it('forgets a count once its window has closed', async () => {
      await admin.query("INSERT INTO chat_quota_windows (key, ends_at, count) VALUES ('visitor-day:someone:2020-01-01T00:00:00.000Z', '2020-01-02T00:00:00Z', 9)");
      await admit(site, asker(1), MODEL);
      expect((await admin.query("SELECT 1 FROM chat_quota_windows WHERE key LIKE '%someone%'")).rows).toEqual([]);
    });
  });

  describe('what the visitor and the owner are shown', () => {
    it('reports what a visitor has left without counting anything', async () => {
      await admit(site, asker(1), MODEL);
      await admit(site, asker(1), MODEL);
      const before = await week();

      const status = await readStatus(site, asker(1), MODEL);
      const today = windows(new Date(String((await one('SELECT now() AS now')).now)));
      expect(status).toEqual({
        quota: { remainingDay: VISITOR_LIMITS.perDay - 2, remainingWeek: VISITOR_LIMITS.perWeek - 2, dayReset: today.dayEnd.toISOString(), weekReset: today.weekEnd.toISOString() },
        budgetSpent: false,
        weekReset: today.weekEnd.toISOString(),
      });
      expect((await readStatus(site, asker(2), MODEL)).quota).toMatchObject({ remainingDay: VISITOR_LIMITS.perDay, remainingWeek: VISITOR_LIMITS.perWeek });
      expect(await week()).toEqual(before);
    });

    it('says the budget is spent when the next call would not fit', async () => {
      await seedWeek(WEEKLY_BUDGET_MICRO_USD - RESERVE + 1);
      expect((await readStatus(site, asker(1), MODEL)).budgetSpent).toBe(true);
    });

    it('raises each alert once a week, however many questions cross the line', async () => {
      const warningAt = Math.ceil((WEEKLY_BUDGET_MICRO_USD * WARNING_PERCENT) / 100);
      await seedWeek(warningAt - RESERVE - 1);
      const alerts = async () => (await admin.query('SELECT percent FROM chat_budget_alerts ORDER BY percent')).rows.map(row => row.percent);

      await admit(site, asker(1), MODEL);
      expect(await alerts()).toEqual([]);
      await admit(site, asker(2), MODEL);
      await admit(site, asker(3), MODEL);
      expect(await alerts()).toEqual([WARNING_PERCENT]);

      await admin.query('UPDATE chat_budget_weeks SET spent_micro_usd = $1 - reserved_micro_usd', [WEEKLY_BUDGET_MICRO_USD]);
      await Promise.all([4, 5, 6].map(n => admit(site, asker(n), MODEL)));
      expect(await alerts()).toEqual([WARNING_PERCENT, 100]);
    });

    it('shows the owner each week\'s spending, calls and alerts, and nothing about visitors', async () => {
      const first = await admit(site, asker(1), MODEL);
      await admit(site, asker(2), MODEL);
      if (first.admitted) await settle(site, first.reservationId, { promptTokens: 3_000, completionTokens: 400 });
      await admin.query('INSERT INTO chat_budget_alerts (week_start, percent) VALUES ($1, 80)', [await thisWeek()]);

      const usage = await readUsage(site);

      expect(usage.weeks).toEqual([{
        weekStart: (await thisWeek()).toISOString(), spentMicroUsd: costMicroUsd(MODEL, 3_000, 400), reservedMicroUsd: RESERVE, calls: 2, unsettled: 1,
      }]);
      expect(usage.alerts).toEqual([{ weekStart: (await thisWeek()).toISOString(), percent: 80, raisedAt: expect.any(String) }]);
      expect(JSON.stringify(usage)).not.toMatch(/visitor|address/);
    });
  });

  describe('what the site\'s login may do', () => {
    it.each([
      'SELECT 1 FROM whoop_users', 'SELECT 1 FROM whoop_cycles', 'SELECT hrv_rmssd_ms FROM whoop_recovery', 'SELECT 1 FROM whoop_workouts',
      'SELECT 1 FROM weekly_habits_summary',
      'DELETE FROM chat_budget_weeks', 'DELETE FROM chat_reservations', 'DELETE FROM chat_budget_alerts', 'TRUNCATE chat_reservations',
      'UPDATE chat_budget_alerts SET percent = 1', 'INSERT INTO whoop_users (id) VALUES (9)',
      'CREATE TABLE notes (body TEXT)', 'DROP VIEW chat_public_weekly', 'ALTER TABLE chat_budget_weeks DROP CONSTRAINT chat_weekly_cap',
    ])('refuses: %s', async statement => {
      await expect(site.query(statement)).rejects.toThrow(/permission denied|must be owner/);
    });

    it('can read the weekly view, and the view has only the approved columns', async () => {
      const { fields } = await site.query('SELECT * FROM chat_public_weekly LIMIT 0');
      expect(fields.map(field => field.name)).toEqual([
        'week_start', 'in_progress', 'training_days', 'meditation_count', 'sports', 'average_strain', 'average_recovery',
        'average_wake_hour', 'average_workout_hour', 'average_bedtime_hour',
        'wake_spread_minutes', 'workout_spread_minutes', 'bedtime_spread_minutes', 'observed_through',
      ]);
    });
  });

  describe('the weekly figures', () => {
    const question = ['How was your training last week?'];
    /** The date `days` after this week's Sunday, as YYYY-MM-DD. */
    let day: (days: number) => string;
    let now: Date;

    const workout = (id: string, sport: string, date: string, startHourUtc: number, hours: number, offset = '-05:00') => {
      const start = new Date(`${date}T00:00:00Z`).getTime() + startHourUtc * 3_600_000;
      return admin.query('INSERT INTO whoop_workouts (id, user_id, start_time, end_time, timezone_offset, sport_name) VALUES ($1, 1, $2, $3, $4, $5)',
        [id, new Date(start), new Date(start + hours * 3_600_000), offset, sport]);
    };
    const cycle = async (id: number, date: string, strain: number | null, recovery: number | null) => {
      await admin.query('INSERT INTO whoop_cycles (id, user_id, start_time, strain) VALUES ($1, 1, $2, $3)', [id, `${date}T12:00:00Z`, strain]);
      await admin.query('INSERT INTO whoop_recovery (cycle_id, user_id, recovery_percentage, hrv_rmssd_ms) VALUES ($1, 1, $2, 61)', [id, recovery]);
    };

    beforeEach(async () => {
      vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA', 'true');
      await admin.query('TRUNCATE whoop_workouts, whoop_recovery, whoop_cycles, whoop_users, weekly_habits_summary');
      const clock = await one("SELECT now() AS now, to_char((now() AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD') AS today");
      now = new Date(String(clock.now));
      const today = new Date(`${String(clock.today)}T00:00:00Z`);
      const sunday = today.getTime() - today.getUTCDay() * 86_400_000;
      day = days => new Date(sunday + days * 86_400_000).toISOString().slice(0, 10);

      await admin.query('INSERT INTO whoop_users (id) VALUES (1)');
      // Last week, complete.
      await admin.query('INSERT INTO weekly_habits_summary VALUES ($1, $2, 3, 4, 6.75, 18.5, 23.25, 0.35, 0.58, 0.47)', [day(-7), day(-1)]);
      await workout('box-1', 'boxing', day(-6), 15, 1.5);
      await workout('box-2', 'boxing', day(-4), 15, 1);
      await workout('lift-1', 'weightlifting_msk', day(-5), 15, 1);
      await workout('lift-2', 'weightlifting', day(-3), 15, 0.5);
      // 02:00 UTC on Sunday is Saturday evening where it happened, so it belongs to last week.
      await workout('run-late', 'running', day(0), 2, 1);
      await workout('swim', 'swimming', day(-5), 15, 1);
      await workout('run-no-offset', 'running', day(-5), 15, 1, 'EST');
      await cycle(1, day(-6), 10, 60);
      await cycle(2, day(-5), 14, 5);
      await cycle(3, day(-4), 0, 80);
      await cycle(4, day(-3), 25, null);
      // This week, in progress.
      await workout('box-now', 'boxing', day(0), 15, 1);
      // Fourteen weeks ago: outside what the view shows.
      await workout('old', 'boxing', day(-98), 15, 1);
      await cycle(9, day(-98), 12, 70);
    });

    afterEach(() => vi.unstubAllEnvs());

    it('gives the week in progress and the twelve before it, from the same definitions as the dashboards', async () => {
      const lines = (await weeklySummaries(site, question, now)).split('\n');

      expect(lines).toHaveLength(2 + 13);
      expect(lines[2]).toContain(`Week of ${day(-84)};`);
      expect(lines.at(-2)).toBe(
        `- Week of ${day(-7)}; training days 4; meditation sessions 3; sessions by sport boxing 2 (2.5 h), running 1 (1 h), weightlifting 2 (1.5 h); `
        + 'average strain 12; average recovery 70%; average wake time 06:45; average workout start 18:30; average bedtime 23:15',
      );
      expect(lines.at(-1)).toBe(
        `- Week of ${day(0)} (still in progress, not a full week); training days unknown; meditation sessions unknown; sessions by sport boxing 1 (1 h); `
        + 'average strain unknown; average recovery unknown; average wake time unknown; average workout start unknown; average bedtime unknown',
      );
      // A week with nothing recorded says so and invents nothing.
      expect(lines[3]).toBe(
        `- Week of ${day(-77)}; training days unknown; meditation sessions unknown; sessions by sport none recorded; `
        + 'average strain unknown; average recovery unknown; average wake time unknown; average workout start unknown; average bedtime unknown',
      );
      expect(lines.join('\n')).not.toMatch(/swim|61|hrv/i);
    });

    it('gives each time\'s spread within the week in whole plus or minus minutes, and nothing where it was not recorded', async () => {
      const weeks = await readWeeklyView(site);
      expect(weeks).toHaveLength(13);
      expect(weeks.find(w => w.weekStart === day(-7))).toMatchObject({ wakeSpreadMinutes: 21, workoutSpreadMinutes: 35, bedtimeSpreadMinutes: 28 });
      expect(weeks.at(-1)).toMatchObject({ wakeSpreadMinutes: null, workoutSpreadMinutes: null, bedtimeSpreadMinutes: null });
    });

    it('reports the latest recorded day', async () => {
      // The fixture's latest record is Sunday; freshness must not depend on today's weekday.
      const fresh = new Date(`${day(0)}T12:00:00.000Z`);
      const stale = new Date(`${day(4)}T12:00:00.000Z`);
      expect(await weeklySummaries(site, question, fresh)).toContain(`The latest recorded day is ${day(0)}.`);
      expect(await weeklySummaries(site, question, stale)).toContain(
        `The latest recorded day is ${day(0)}, more than 2 days ago: say the figures may be out of date.`,
      );
    });

    it('shows nothing once a second WHOOP account exists', async () => {
      await admin.query('INSERT INTO whoop_users (id) VALUES (2)');
      expect(await weeklySummaries(site, question, now)).toBe('');
    });

    it('reads nothing while the owner has not allowed it', async () => {
      vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA', 'false');
      expect(await weeklySummaries(site, question, now)).toBe('');
    });
  });
});
