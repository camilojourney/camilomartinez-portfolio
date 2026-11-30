import type { ChatLimitNotice, ChatQuota, ChatStatus } from '@/types/chat';
import { VISITOR_LIMITS } from './policy';

/**
 * How the server tells the browser what a visitor has left. The route writes these shapes and the
 * widget reads them, so both sides import this file and cannot disagree on a name.
 */

/** Every reply from the chat route carries the visitor's quota in this header, as JSON. */
export const QUOTA_HEADER = 'x-chat-quota';

const isInstant = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value));
const isCount = (value: unknown, max: number): value is number => Number.isInteger(value) && Number(value) >= 0 && Number(value) <= max;

/** A quota the server sent, or null when the value is not one. The browser trusts nothing else. */
export function parseQuota(value: unknown): ChatQuota | null {
  if (!value || typeof value !== 'object') return null;
  const { remainingDay, remainingWeek, dayReset, weekReset } = value as Record<string, unknown>;
  return isCount(remainingDay, VISITOR_LIMITS.perDay) && isCount(remainingWeek, VISITOR_LIMITS.perWeek)
    && isInstant(dayReset) && isInstant(weekReset)
    ? { remainingDay, remainingWeek, dayReset, weekReset }
    : null;
}

export function parseLimit(value: unknown): ChatLimitNotice | null {
  if (!value || typeof value !== 'object') return null;
  const { error, message, resetAt } = value as Record<string, unknown>;
  return typeof error === 'string' && typeof message === 'string' && message.trim() && isInstant(resetAt)
    ? { error: error as ChatLimitNotice['error'], message, resetAt }
    : null;
}

/**
 * The refusal a 429 response carries. One that is not the chat route's own, such as a refusal
 * from the host's firewall, still gets a wait: its Retry-After in seconds, or a minute.
 */
export async function limitFrom(response: Response, now: number): Promise<ChatLimitNotice> {
  const body: unknown = await response.json().catch(() => null);
  const own = parseLimit(body);
  if (own) return own;
  const message = body && typeof body === 'object' ? (body as Record<string, unknown>).message : undefined;
  const retryAfter = Number(response.headers.get('retry-after'));
  const seconds = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 60;
  return {
    error: 'minute_limit',
    message: typeof message === 'string' && message.trim() ? message : 'Too many questions right now. Wait a moment, then ask again.',
    resetAt: new Date(now + seconds * 1_000).toISOString(),
  };
}

export function parseStatus(value: unknown): ChatStatus | null {
  if (!value || typeof value !== 'object') return null;
  const quota = parseQuota((value as Record<string, unknown>).quota);
  return quota ? { quota, limit: parseLimit((value as Record<string, unknown>).limit) } : null;
}

export function quotaFromHeader(response: Response): ChatQuota | null {
  try {
    return parseQuota(JSON.parse(response.headers.get(QUOTA_HEADER) ?? 'null'));
  } catch {
    return null;
  }
}

/**
 * When the visitor may ask again, or null if they may ask now. A used-up allowance stops them as
 * surely as a refusal does, so they are told before they try. The visitor's own clock ends the
 * wait, so a failed refresh can never leave the input locked.
 */
export function blockedUntil(quota: ChatQuota | null, limit: ChatLimitNotice | null, now: number): string | null {
  const ends = [
    limit?.resetAt,
    quota?.remainingWeek === 0 ? quota.weekReset : undefined,
    quota?.remainingDay === 0 ? quota.dayReset : undefined,
  ].filter((end): end is string => end !== undefined && now < Date.parse(end));
  return ends.sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;
}

/** The time left until `until`, in its two largest units: "3d 5h", "5h 12m", "12m 30s", "30s". */
export function countdown(until: string, now: number): string {
  const seconds = Math.max(0, Math.ceil((Date.parse(until) - now) / 1_000));
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return minutes ? `${minutes}m ${seconds % 60}s` : `${seconds}s`;
}
