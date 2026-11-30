/** How many questions a visitor has left, and when each allowance starts again (ISO 8601, UTC). */
export interface ChatQuota {
  remainingDay: number;
  remainingWeek: number;
  dayReset: string;
  weekReset: string;
}

/** Why a question was not sent to the model. */
export type ChatLimitReason = 'weekly_budget' | 'minute_limit' | 'daily_limit' | 'weekly_limit' | 'address_limit';

/** Told to a visitor who cannot ask right now: why, in words, and when they can again. */
export interface ChatLimitNotice {
  error: ChatLimitReason;
  message: string;
  resetAt: string;
}

/** What the server reports before a question is asked. `limit` is null while the visitor can ask. */
export interface ChatStatus {
  quota: ChatQuota;
  limit: ChatLimitNotice | null;
}

/** One message of the conversation the browser sends back with each question. */
export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}
