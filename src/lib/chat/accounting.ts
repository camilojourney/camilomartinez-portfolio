import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';

import type { ChatLimitReason, ChatQuota } from '@/types/chat';
import {
  ADDRESS_LIMITS, VISITOR_LIMITS, WARNING_PERCENT, WEEKLY_BUDGET_MICRO_USD,
  costMicroUsd, windows, worstCaseMicroUsd,
} from './policy';
import type { Visitor } from './visitor';

/**
 * The assistant's ledger: what each week has cost, what is set aside for calls still running, and
 * how many questions each visitor has asked. It lives in Postgres so every server instance shares
 * one count. It stores no message, no answer and no health data.
 */

type Row = Record<string, unknown>;

interface Connection {
  query(text: string, values?: unknown[]): Promise<{ rows: Row[] }>;
  /** Pass true to discard a connection that failed instead of returning it to the pool. */
  release(destroy?: boolean): void;
}

/** All the ledger needs from Postgres, so a test can stand a fake in its place. */
export interface ChatDatabase {
  connect(): Promise<Connection>;
}

type Asker = Pick<Visitor, 'visitorKey' | 'addressKey'>;

let pool: Pool | undefined;

/** Null when `CHAT_DATABASE_URL` is unset: without a ledger no call may be made. */
export function chatDatabase(env: Record<string, string | undefined> = process.env): ChatDatabase | null {
  const connectionString = env.CHAT_DATABASE_URL?.trim();
  if (!connectionString) return null;
  pool ??= new Pool({ connectionString, max: 2, connectionTimeoutMillis: 3_000, query_timeout: 5_000 });
  return pool;
}

// Give up instead of queueing behind a stuck request, and let Postgres end a transaction whose
// server was frozen part-way, so one lost request cannot hold a week's lock.
const GUARDS = "SET LOCAL lock_timeout = '3s'; SET LOCAL statement_timeout = '5s'; SET LOCAL idle_in_transaction_session_timeout = '10s'";

/** Runs `work` in one transaction: everything it writes is kept together or not at all. */
async function transaction<T>(database: ChatDatabase, work: (db: Connection) => Promise<T>): Promise<T> {
  const db = await database.connect();
  let failed = false;
  try {
    await db.query('BEGIN');
    await db.query(GUARDS);
    const result = await work(db);
    await db.query('COMMIT');
    return result;
  } catch (error) {
    failed = true;
    // The first error is the one to report. A connection that cannot roll back is discarded below.
    await db.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    db.release(failed);
  }
}

/** A timestamp column as a Date. The driver returns one already; a fake or a text column may not. */
function instant(value: unknown): Date {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error('ledger_time_unreadable');
  return date;
}

// Postgres keeps the time, so every server instance agrees on which minute, day and week it is.
async function databaseNow(db: Connection): Promise<Date> {
  return instant((await db.query('SELECT now() AS now')).rows[0]?.now);
}

const amount = (value: unknown): number => {
  const micro = Number(value);
  if (!Number.isSafeInteger(micro) || micro < 0) throw new Error('ledger_amount_unreadable');
  return micro;
};

/**
 * Locks the week's row and returns what the week has committed: money spent plus money set aside.
 * Every admission and settlement of a week takes this lock first, so they run one at a time and a
 * budget check can never interleave with another request's reservation.
 */
async function lockWeek(db: Connection, week: Date): Promise<number> {
  const row = (await db.query(
    'SELECT spent_micro_usd, reserved_micro_usd FROM chat_budget_weeks WHERE week_start = $1 FOR UPDATE', [week],
  )).rows[0];
  if (!row) throw new Error('ledger_week_missing');
  return amount(row.spent_micro_usd) + amount(row.reserved_micro_usd);
}

interface Allowance {
  key: string;
  max: number;
  endsAt: Date;
  reason: ChatLimitReason;
}

function allowancesFor(asker: Asker, now: Date) {
  const w = windows(now);
  const key = (scope: string, who: string, start: Date) => `${scope}:${who}:${start.toISOString()}`;
  const day: Allowance = { key: key('visitor-day', asker.visitorKey, w.day), max: VISITOR_LIMITS.perDay, endsAt: w.dayEnd, reason: 'daily_limit' };
  const week: Allowance = { key: key('visitor-week', asker.visitorKey, w.week), max: VISITOR_LIMITS.perWeek, endsAt: w.weekEnd, reason: 'weekly_limit' };
  const others: Allowance[] = [
    { key: key('visitor-minute', asker.visitorKey, w.minute), max: VISITOR_LIMITS.perMinute, endsAt: w.minuteEnd, reason: 'minute_limit' },
    { key: key('address-day', asker.addressKey, w.day), max: ADDRESS_LIMITS.perDay, endsAt: w.dayEnd, reason: 'address_limit' },
    { key: key('address-week', asker.addressKey, w.week), max: ADDRESS_LIMITS.perWeek, endsAt: w.weekEnd, reason: 'address_limit' },
  ];
  return { day, week, all: [day, week, ...others] };
}

async function questionsAsked(db: Connection, allowances: Allowance[]): Promise<Map<string, number>> {
  const result = await db.query('SELECT key, count FROM chat_quota_windows WHERE key = ANY($1::text[])', [allowances.map(a => a.key)]);
  return new Map(result.rows.map(row => [String(row.key), Number(row.count)]));
}

function quotaLeft(allowances: ReturnType<typeof allowancesFor>, asked: Map<string, number>, justAsked = 0): ChatQuota {
  const left = (allowance: Allowance) => Math.max(0, allowance.max - (asked.get(allowance.key) ?? 0) - justAsked);
  return {
    remainingDay: left(allowances.day),
    remainingWeek: left(allowances.week),
    dayReset: allowances.day.endsAt.toISOString(),
    weekReset: allowances.week.endsAt.toISOString(),
  };
}

async function recordAlert(db: Connection, week: Date, percent: number): Promise<void> {
  // One row per week and level: the owner is told once, however many requests cross the line.
  await db.query('INSERT INTO chat_budget_alerts (week_start, percent) VALUES ($1, $2) ON CONFLICT DO NOTHING', [week, percent]);
}

export type Admission =
  | { admitted: true; reservationId: string; quota: ChatQuota }
  | { admitted: false; reason: ChatLimitReason; resetAt: string; quota: ChatQuota };

/**
 * Decides whether one call to `model` may be made, and if so sets its worst-case cost aside and
 * counts the question, all in one transaction. Call this before every model call and never call the
 * model without an admission. Throws, admitting nothing, when the model has no price or the ledger
 * cannot be read or written.
 */
export async function admit(database: ChatDatabase, asker: Asker, model: string): Promise<Admission> {
  const reserve = worstCaseMicroUsd(model);
  return transaction(database, async db => {
    const now = await databaseNow(db);
    const { week, weekEnd } = windows(now);
    await db.query('INSERT INTO chat_budget_weeks (week_start) VALUES ($1) ON CONFLICT DO NOTHING', [week]);
    const committed = await lockWeek(db, week);
    const allowances = allowancesFor(asker, now);
    const asked = await questionsAsked(db, allowances.all);

    if (committed + reserve > WEEKLY_BUDGET_MICRO_USD) {
      await recordAlert(db, week, 100);
      return { admitted: false, reason: 'weekly_budget', resetAt: weekEnd.toISOString(), quota: quotaLeft(allowances, asked) };
    }
    // When several allowances are used up, report the one that opens last: that is when the visitor can ask again.
    const [binding] = allowances.all
      .filter(allowance => (asked.get(allowance.key) ?? 0) >= allowance.max)
      .sort((a, b) => b.endsAt.getTime() - a.endsAt.getTime());
    if (binding) {
      return { admitted: false, reason: binding.reason, resetAt: binding.endsAt.toISOString(), quota: quotaLeft(allowances, asked) };
    }

    const reservationId = randomUUID();
    await db.query(
      'INSERT INTO chat_reservations (id, week_start, model, reserved_micro_usd) VALUES ($1, $2, $3, $4)',
      [reservationId, week, model, reserve],
    );
    await db.query('UPDATE chat_budget_weeks SET reserved_micro_usd = reserved_micro_usd + $2 WHERE week_start = $1', [week, reserve]);
    await db.query(
      'INSERT INTO chat_quota_windows (key, ends_at, count) SELECT key, ends_at, 1 FROM unnest($1::text[], $2::timestamptz[]) AS asked(key, ends_at)'
      + ' ON CONFLICT (key) DO UPDATE SET count = chat_quota_windows.count + 1',
      [allowances.all.map(a => a.key), allowances.all.map(a => a.endsAt)],
    );
    // Counts whose window has closed are of no further use; removing them keeps no trace of old visitors.
    await db.query('DELETE FROM chat_quota_windows WHERE ends_at <= $1', [now]);
    if ((committed + reserve) * 100 >= WEEKLY_BUDGET_MICRO_USD * WARNING_PERCENT) await recordAlert(db, week, WARNING_PERCENT);
    return { admitted: true, reservationId, quota: quotaLeft(allowances, asked, 1) };
  });
}

/**
 * Replaces a call's reservation with what the provider reports it used. Call it only with usage
 * the provider returned for a finished call: a call that timed out, was cut off or reported nothing
 * is left alone, so its full reservation stays counted until the week ends. Settling twice changes
 * nothing. Throws, changing nothing, for an unknown reservation or usage the model cannot have had.
 */
export async function settle(
  database: ChatDatabase, reservationId: string, usage: { promptTokens: number; completionTokens: number },
): Promise<void> {
  await transaction(database, async db => {
    const found = (await db.query('SELECT week_start FROM chat_reservations WHERE id = $1', [reservationId])).rows[0];
    if (!found) throw new Error('reservation_missing');
    const week = instant(found.week_start);
    await lockWeek(db, week);
    const reservation = (await db.query(
      'SELECT model, reserved_micro_usd, actual_micro_usd FROM chat_reservations WHERE id = $1 FOR UPDATE', [reservationId],
    )).rows[0];
    if (!reservation) throw new Error('reservation_missing');
    if (reservation.actual_micro_usd !== null) return;

    const reserved = amount(reservation.reserved_micro_usd);
    const actual = costMicroUsd(String(reservation.model), usage.promptTokens, usage.completionTokens);
    if (actual > reserved) throw new Error('implausible_usage');
    await db.query(
      'UPDATE chat_budget_weeks SET reserved_micro_usd = reserved_micro_usd - $2, spent_micro_usd = spent_micro_usd + $3 WHERE week_start = $1',
      [week, reserved, actual],
    );
    await db.query(
      'UPDATE chat_reservations SET actual_micro_usd = $2, prompt_tokens = $3, completion_tokens = $4, settled_at = now() WHERE id = $1',
      [reservationId, actual, usage.promptTokens, usage.completionTokens],
    );
  });
}

/** What a visitor has left, and whether the week's budget can still pay for a call to `model`. */
export async function readStatus(
  database: ChatDatabase, asker: Asker, model: string,
): Promise<{ quota: ChatQuota; budgetSpent: boolean; weekReset: string }> {
  const reserve = worstCaseMicroUsd(model);
  const db = await database.connect();
  try {
    const now = await databaseNow(db);
    const { week, weekEnd } = windows(now);
    const allowances = allowancesFor(asker, now);
    const asked = await questionsAsked(db, [allowances.day, allowances.week]);
    const row = (await db.query('SELECT spent_micro_usd, reserved_micro_usd FROM chat_budget_weeks WHERE week_start = $1', [week])).rows[0];
    const committed = row ? amount(row.spent_micro_usd) + amount(row.reserved_micro_usd) : 0;
    return {
      quota: quotaLeft(allowances, asked),
      budgetSpent: committed + reserve > WEEKLY_BUDGET_MICRO_USD,
      weekReset: weekEnd.toISOString(),
    };
  } finally {
    db.release();
  }
}

export interface WeekUsage {
  weekStart: string;
  spentMicroUsd: number;
  reservedMicroUsd: number;
  /** Calls admitted in the week, and how many of them never reported their usage. */
  calls: number;
  unsettled: number;
}

export interface BudgetAlert {
  weekStart: string;
  percent: number;
  raisedAt: string;
}

/** The last quarter's weeks and alerts for the owner. The caller must have checked that it is the owner asking. */
export async function readUsage(database: ChatDatabase): Promise<{ weeks: WeekUsage[]; alerts: BudgetAlert[] }> {
  const db = await database.connect();
  try {
    const weeks = await db.query(
      'SELECT w.week_start, w.spent_micro_usd, w.reserved_micro_usd, count(r.id) AS calls,'
      + ' count(r.id) FILTER (WHERE r.actual_micro_usd IS NULL) AS unsettled'
      + ' FROM chat_budget_weeks w LEFT JOIN chat_reservations r ON r.week_start = w.week_start'
      + ' GROUP BY w.week_start ORDER BY w.week_start DESC LIMIT 13',
    );
    const alerts = await db.query('SELECT week_start, percent, created_at FROM chat_budget_alerts ORDER BY created_at DESC LIMIT 26');
    return {
      weeks: weeks.rows.map(row => ({
        weekStart: instant(row.week_start).toISOString(),
        spentMicroUsd: amount(row.spent_micro_usd),
        reservedMicroUsd: amount(row.reserved_micro_usd),
        calls: Number(row.calls),
        unsettled: Number(row.unsettled),
      })),
      alerts: alerts.rows.map(row => ({
        weekStart: instant(row.week_start).toISOString(),
        percent: Number(row.percent),
        raisedAt: instant(row.created_at).toISOString(),
      })),
    };
  } finally {
    db.release();
  }
}
