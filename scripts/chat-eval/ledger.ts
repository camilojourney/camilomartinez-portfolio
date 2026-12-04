import { Pool } from 'pg';

/** What the evaluation reads from the assistant's ledger, and the one thing it changes there. */
export interface Ledger {
  /** The database's own clock, to tell which calls a question caused. */
  now(): Promise<string>;
  /** Everything the ledger has spent or set aside, in millionths of a dollar. */
  totalMicroUsd(): Promise<number>;
  /** The calls recorded since a moment of the database's clock, oldest first. */
  callsSince(moment: string): Promise<LedgerCall[]>;
  /** Forgets how many questions each visitor has asked. The spend is left as it is. */
  clearQuestionCounts(): Promise<void>;
  close(): Promise<void>;
}

export interface LedgerCall {
  model: string;
  /** What the call cost. A call that never reported its usage keeps its whole reservation. */
  microUsd: number;
  promptTokens: number | null;
  completionTokens: number | null;
  /** The provider finished billing (false means the full reservation is still held). */
  settled?: boolean;
}

const LOCAL_HOSTS = new Set(['127.0.0.1', '[::1]']);

/**
 * The evaluation clears question counts between cases, which a live ledger must never see. So it
 * takes only a database on this machine, and says why when it is given another.
 */
export function localLedgerUrl(url: string | undefined): string {
  const trimmed = url?.trim();
  if (!trimmed) throw new Error('CHAT_EVAL_DATABASE_URL is not set');
  const parsed = new URL(trimmed);
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)
    || !LOCAL_HOSTS.has(parsed.hostname)
    || !/^\/portfolio_chat_eval_[a-z0-9_]+$/.test(parsed.pathname)
    || parsed.search || parsed.hash || !parsed.username) {
    throw new Error('The evaluation requires a dedicated loopback portfolio_chat_eval_* database without URL options');
  }
  return trimmed;
}

const count = (value: unknown) => (value === null || value === undefined ? null : Number(value));

export function openLedger(url: string): Ledger {
  const pool = new Pool({ connectionString: localLedgerUrl(url), max: 1, connectionTimeoutMillis: 3_000, query_timeout: 5_000 });
  return {
    async now() {
      const { rows } = await pool.query<{ moment: string }>('SELECT now()::text AS moment');
      return rows[0]?.moment ?? '';
    },
    async totalMicroUsd() {
      const { rows } = await pool.query<{ total: string }>('SELECT COALESCE(SUM(spent_micro_usd + reserved_micro_usd), 0)::text AS total FROM chat_budget_weeks');
      return Number(rows[0]?.total ?? 0);
    },
    async callsSince(moment) {
      // The SSE done frame may precede settlement. Give that transaction time to finish;
      // unresolved reservations are still counted in full, with no fabricated token usage.
      for (let attempt = 0; ; attempt++) {
        const { rows } = await pool.query<Record<string, unknown>>(
          'SELECT model, COALESCE(actual_micro_usd, reserved_micro_usd) AS micro_usd, prompt_tokens, completion_tokens, settled_at IS NOT NULL AS settled FROM chat_reservations WHERE created_at >= $1::timestamptz ORDER BY created_at',
          [moment],
        );
        if (attempt >= 20 || rows.every(row => row.settled === true)) {
          return rows.map(row => ({ model: String(row.model), microUsd: Number(row.micro_usd), promptTokens: count(row.prompt_tokens), completionTokens: count(row.completion_tokens), settled: row.settled === true }));
        }
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    },
    async clearQuestionCounts() {
      const connection = await pool.connect();
      try {
        const { rows } = await connection.query<{ name: string }>('SELECT current_database() AS name');
        if (rows[0]?.name !== new URL(url).pathname.slice(1)) throw new Error('Unexpected evaluation database');
        await connection.query('DELETE FROM chat_quota_windows');
      } finally {
        connection.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
}
