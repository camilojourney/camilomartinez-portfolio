import { after } from 'next/server';

import { CHAT_UNAVAILABLE_RECRUITER_FALLBACK } from '@/data/profile';
import { askAssistant, assistantStatus } from '@/lib/chat/assistant';
import { VISITOR_LIMITS } from '@/lib/chat/policy';
import { plainCharacters } from '@/lib/chat/plain-characters';
import { HISTORY_MAX_MESSAGES, MESSAGE_MAX_CHARS } from '@/lib/chat/prompt';
import { QUOTA_HEADER } from '@/lib/chat/quota';
import { EMAIL } from '@/lib/site';
import type { ChatLimitNotice, ChatLimitReason, ChatQuota, ChatStatus, ChatTurn } from '@/types/chat';

/**
 * The site assistant over HTTP. POST asks one question and streams the answer as server-sent
 * events; GET reports what the visitor has left. Anyone may call it, so the body is all a visitor
 * controls: the model, its rules, its tools and the data it reads are fixed on the server.
 */

export const dynamic = 'force-dynamic';

/** A question and ten earlier messages fit well inside this. A larger body is refused. */
const MAX_BODY_BYTES = 32_000;

const CONTACT = `email me at [${EMAIL}](mailto:${EMAIL})`;

const LIMIT_MESSAGES: Record<ChatLimitReason, string> = {
  weekly_budget: `I have used up this week's budget for answers. You can still read [my projects](/projects) or ${CONTACT}.`,
  daily_limit: `You have asked today's ${VISITOR_LIMITS.perDay} questions. You can ask again when the count resets, or ${CONTACT}.`,
  weekly_limit: `You have asked this week's ${VISITOR_LIMITS.perWeek} questions. You can ask again when the count resets, or ${CONTACT}.`,
  minute_limit: 'That is a lot of questions in one minute. Wait a moment, then ask again.',
  address_limit: `Too many questions have come from your network. You can ask again when the count resets, or ${CONTACT}.`,
};

const limitNotice = (reason: ChatLimitReason, resetAt: string): ChatLimitNotice => ({ error: reason, message: LIMIT_MESSAGES[reason], resetAt });

function headers(quota?: ChatQuota, cookie?: string): Headers {
  const result = new Headers({ 'Cache-Control': 'no-store' });
  if (quota) result.set(QUOTA_HEADER, JSON.stringify(quota));
  if (cookie) result.set('Set-Cookie', cookie);
  return result;
}

const frame = (event: object | '[DONE]') => `data: ${typeof event === 'string' ? event : JSON.stringify(event)}\n\n`;
const UNAVAILABLE = frame({ error: 'assistant_unavailable', content: CHAT_UNAVAILABLE_RECRUITER_FALLBACK });
const DONE = frame('[DONE]');

function eventStream(body: BodyInit, status: number, quota?: ChatQuota, cookie?: string): Response {
  const result = headers(quota, cookie);
  result.set('Content-Type', 'text/event-stream');
  return new Response(body, { status, headers: result });
}

/** What every failure looks like to a visitor: the facts a recruiter came for and a way to reach the owner. Nothing about the cause. */
const unavailable = (quota?: ChatQuota, cookie?: string) => eventStream(UNAVAILABLE + DONE, 503, quota, cookie);

/** The answer as server-sent events. If the provider fails part-way, the fallback follows what was already sent. */
function answerEvents(text: ReadableStream<string>): ReadableStream<Uint8Array> {
  const reader = text.getReader();
  const encoder = new TextEncoder();
  return new ReadableStream({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (!done) {
          controller.enqueue(encoder.encode(frame({ content: plainCharacters(value) })));
          return;
        }
      } catch {
        controller.enqueue(encoder.encode(UNAVAILABLE));
      }
      controller.enqueue(encoder.encode(DONE));
      controller.close();
    },
    cancel: () => reader.cancel(),
  });
}

const messageText = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, MESSAGE_MAX_CHARS) : null);

/**
 * The question and the recent conversation from a request body, or null when there is no question.
 * Only the two roles a visitor's conversation has are kept, so a body cannot add a system message.
 */
function readTurn(body: unknown): { message: string; history: ChatTurn[] } | null {
  if (!body || typeof body !== 'object') return null;
  const { message: rawMessage, conversationHistory } = body as Record<string, unknown>;
  const message = messageText(rawMessage);
  if (!message) return null;
  const history = (Array.isArray(conversationHistory) ? conversationHistory : []).flatMap((entry: unknown): ChatTurn[] => {
    if (!entry || typeof entry !== 'object') return [];
    const { role, content: rawContent } = entry as Record<string, unknown>;
    const content = messageText(rawContent);
    return content && (role === 'user' || role === 'assistant') ? [{ role, content }] : [];
  });
  return { message, history: history.slice(-HISTORY_MAX_MESSAGES) };
}

/** Our own error codes are safe to log. Anything else may quote a connection string, so it is not. */
const errorCode = (error: unknown) => (error instanceof Error && /^[a-z_]+$/.test(error.message) ? error.message : 'unexpected');

export async function GET(request: Request) {
  try {
    const status = await assistantStatus(request);
    if (status && 'retryAfter' in status) {
      const result = headers();
      result.set('Retry-After', String(status.retryAfter));
      return Response.json({ error: 'status_limit' }, { status: 429, headers: result });
    }
    if (status) {
      const { quota, budgetSpent, weekReset, cookie } = status;
      const limit = budgetSpent ? limitNotice('weekly_budget', weekReset)
        : quota.remainingWeek === 0 ? limitNotice('weekly_limit', quota.weekReset)
          : quota.remainingDay === 0 ? limitNotice('daily_limit', quota.dayReset)
            : null;
      return Response.json({ quota, limit } satisfies ChatStatus, { headers: headers(quota, cookie) });
    }
  } catch (error) {
    console.error('[chat] status_failed', errorCode(error));
  }
  return Response.json({ error: 'assistant_unavailable' }, { status: 503, headers: headers() });
}

export async function POST(request: Request) {
  // The header lets an oversized body be refused early; the bytes are counted as well because the
  // header can be absent or wrong.
  const tooLarge = () => Response.json({ error: 'request_too_large' }, { status: 413 });
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return tooLarge();
  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return tooLarge();

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'invalid_json' }, { status: 400 });
  }
  const turn = readTurn(body);
  if (!turn) return Response.json({ error: 'Message is required' }, { status: 400 });

  try {
    const reply = await askAssistant(request, turn);
    if (reply.status === 'unavailable') return unavailable(reply.quota, reply.cookie);
    if (reply.status === 'limited') {
      const result = headers(reply.quota, reply.cookie);
      result.set('Retry-After', String(Math.max(1, Math.ceil((Date.parse(reply.resetAt) - Date.now()) / 1_000))));
      return Response.json(limitNotice(reply.reason, reply.resetAt), { status: 429, headers: result });
    }
    if (reply.status === 'direct') return eventStream(frame({ content: plainCharacters(reply.text) }) + DONE, 200, undefined, reply.cookie);
    // The call is settled when the provider's stream ends, which can be after the visitor has gone.
    after(reply.finished);
    return eventStream(answerEvents(reply.text), 200, reply.quota, reply.cookie);
  } catch (error) {
    // The ledger failed, so no call was made.
    console.error('[chat] ledger_failed', errorCode(error));
    return unavailable();
  }
}
