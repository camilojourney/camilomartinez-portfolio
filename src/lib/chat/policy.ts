/**
 * The assistant's limits and prices, in one place. The server enforces them and the browser shows
 * them, so this file holds plain values and arithmetic only: no clock, network or database.
 */

/** How many questions one visitor may ask. */
export const VISITOR_LIMITS = { perMinute: 3, perDay: 10, perWeek: 30 } as const;

/** A looser ceiling per network address, for a visitor who clears the cookie that identifies them. */
export const ADDRESS_LIMITS = { perDay: 30, perWeek: 100 } as const;

/** Local admission for status reads, independent of the durable question allowances. */
export const STATUS_READ_LIMIT = { count: 10, windowMs: 10_000 } as const;

/**
 * The most the assistant may cost in one week: 2 US dollars. Money is counted in micro-dollars
 * (millionths of a dollar) and a week runs Monday 00:00 UTC to the next, with nothing carried over.
 */
export const WEEKLY_BUDGET_MICRO_USD = 2_000_000;

/** The owner is warned once the week's committed cost reaches this share of the budget. */
export const WARNING_PERCENT = 80;

/** The longest answer requested from the model, reasoning included. */
export const MAX_COMPLETION_TOKENS = 500;

interface PricedModel {
  /** Nano-dollars per token: $0.075 per million tokens is 75. */
  inputNanoUsd: number;
  outputNanoUsd: number;
  /** The most tokens one request can be billed for, from the model's published limits. */
  contextWindowTokens: number;
  maxOutputTokens: number;
}

// Groq's published prices and limits, read from each model's page on 2026-11-30. A model that is
// not in this table cannot be called: an unknown price means no call, never a guessed one.
const MODELS: Readonly<Record<string, PricedModel>> = {
  'openai/gpt-oss-20b': { inputNanoUsd: 75, outputNanoUsd: 300, contextWindowTokens: 131_072, maxOutputTokens: 65_536 },
  'openai/gpt-oss-120b': { inputNanoUsd: 150, outputNanoUsd: 600, contextWindowTokens: 131_072, maxOutputTokens: 65_536 },
};

function priced(model: string): PricedModel {
  const found = Object.hasOwn(MODELS, model) ? MODELS[model] : undefined;
  if (!found) throw new Error('unpriced_model');
  return found;
}

const isTokenCount = (value: number) => Number.isSafeInteger(value) && value >= 0;

/**
 * What a call cost in micro-dollars. A fraction of a micro-dollar is rounded up, so the ledger never
 * records less than was billed. Throws for a model without a price and for token counts the model
 * cannot have produced, so a malformed usage report is never trusted.
 */
export function costMicroUsd(model: string, promptTokens: number, completionTokens: number): number {
  const price = priced(model);
  if (!isTokenCount(promptTokens) || !isTokenCount(completionTokens)
    || promptTokens > price.contextWindowTokens || completionTokens > price.maxOutputTokens) {
    throw new Error('implausible_usage');
  }
  return Math.ceil((promptTokens * price.inputNanoUsd + completionTokens * price.outputNanoUsd) / 1_000);
}

/**
 * The most one call to `model` can cost: a full context window in and the longest answer out. It is
 * set aside before the call, so the budget holds even if the provider ignores the requested limits.
 */
export function worstCaseMicroUsd(model: string): number {
  const price = priced(model);
  return costMicroUsd(model, price.contextWindowTokens, price.maxOutputTokens);
}

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/** The UTC minute, day and Monday week holding `now`, each with the instant it ends. */
export function windows(now: Date) {
  const minute = new Date(Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS);
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  // getUTCDay() is 0 on Sunday; (day + 6) % 7 is the number of days since Monday.
  const week = new Date(day.getTime() - ((day.getUTCDay() + 6) % 7) * DAY_MS);
  return {
    minute, minuteEnd: new Date(minute.getTime() + MINUTE_MS),
    day, dayEnd: new Date(day.getTime() + DAY_MS),
    week, weekEnd: new Date(week.getTime() + 7 * DAY_MS),
  };
}
