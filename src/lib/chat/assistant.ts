import type { ChatLimitReason, ChatQuota, ChatTurn } from '@/types/chat';
import { admit, chatDatabase, readStatus, settle, type ChatDatabase } from './accounting';
import { weeklySummaries } from './charts';
import { MAX_COMPLETION_TOKENS, STATUS_READ_LIMIT } from './policy';
import { buildMessages } from './prompt';
import { routeQuestion, sheetAnswer } from './question-sheet';
import { chatProvider, createChatClient, type ChatProvider } from './provider';
import { identifyVisitor, type Visitor } from './visitor';

/**
 * The one place the site calls a language model. Every call goes through the same steps, in this
 * order: identify the visitor, have the ledger admit the call, make it once, then settle what it
 * cost. No other file creates a model client, so nothing can spend without an admission.
 */

/** How long one answer may take, start to finish, before the visitor gets the fallback instead. */
const ANSWER_TIMEOUT_MS = 20_000;

export type AssistantReply =
  /** No answer can be given: not set up, or the provider failed. The visitor gets the fallback. */
  | { status: 'unavailable'; quota?: ChatQuota; cookie?: string }
  /** A limit was reached, so the model was not called. */
  | { status: 'limited'; reason: ChatLimitReason; resetAt: string; quota: ChatQuota; cookie: string }
  /** The message was on the question sheet: the approved answer, or the weekly template. No model was called, the ledger was not touched and no budget was spent. */
  | { status: 'direct'; cookie: string; text: string }
  | {
    status: 'answering';
    quota: ChatQuota;
    cookie: string;
    /** The answer, piece by piece. It errors if the provider fails part-way. */
    text: ReadableStream<string>;
    /** Settles once the call has ended and its cost is recorded. Keep the server alive until then. */
    finished: Promise<void>;
  };

interface Setup {
  provider: ChatProvider;
  database: ChatDatabase;
  visitor: Visitor;
}

/** Everything a call needs, or null when the assistant is not set up. What is missing is named in the server log, never to the visitor. */
function setup(request: Request): Setup | null {
  const provider = chatProvider();
  const database = chatDatabase();
  const visitor = identifyVisitor(request);
  if (provider && database && visitor) return { provider, database, visitor };
  console.warn('[chat] not_configured', { provider: Boolean(provider), ledger: Boolean(database), visitorSecret: Boolean(visitor) });
  return null;
}

interface Usage {
  promptTokens: number;
  completionTokens: number;
}

/** The token counts a stream chunk carries, wherever the provider put them, or null. */
function reportedUsage(chunk: unknown): Usage | null {
  const { usage, x_groq: groq } = chunk as { usage?: unknown; x_groq?: { usage?: unknown } };
  const found = (usage ?? groq?.usage) as { prompt_tokens?: unknown; completion_tokens?: unknown } | null | undefined;
  return found && typeof found.prompt_tokens === 'number' && typeof found.completion_tokens === 'number'
    ? { promptTokens: found.prompt_tokens, completionTokens: found.completion_tokens }
    : null;
}

/**
 * The provider's own short name for why it refused, such as "invalid_api_key". Only a plain
 * identifier is passed on: a provider's message can echo a key or a prompt, and must not be logged.
 */
function refusalCode(error: unknown): string | null {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && /^[a-z0-9_]{1,64}$/.test(code) ? code : null;
}

async function settleQuietly(database: ChatDatabase, reservationId: string, usage: Usage): Promise<void> {
  try {
    await settle(database, reservationId, usage);
  } catch {
    // The reservation stays counted in full, which errs toward spending less, never more.
    console.error('[chat] settlement_failed');
  }
}

type ModelStream = AsyncIterable<{ choices: Array<{ delta?: { content?: string | null }; finish_reason?: string | null }> }>;

/**
 * Reads the provider's stream to its end and settles the call, passing the text on as it arrives.
 * It keeps reading after the visitor has left: only a call that finished reports what it cost, and
 * a call that never reports keeps its whole reservation.
 */
function relay(stream: ModelStream, settleWith: (usage: Usage) => Promise<void>, stopTimer: () => void) {
  // Null once the visitor has left: the text then has nowhere to go, and the reading goes on.
  const visitor: { controller: ReadableStreamDefaultController<string> | null } = { controller: null };
  const text = new ReadableStream<string>({
    start(controller) { visitor.controller = controller; },
    cancel() { visitor.controller = null; },
  });
  const finished = (async () => {
    let usage: Usage | null = null;
    let ended = false;
    try {
      for await (const chunk of stream) {
        usage = reportedUsage(chunk) ?? usage;
        const choice = chunk.choices[0];
        if (choice?.finish_reason) ended = true;
        if (choice?.delta?.content) visitor.controller?.enqueue(choice.delta.content);
      }
    } catch {
      // Cut off or timed out. What arrived before that still counts below.
    } finally {
      stopTimer();
    }
    if (ended) visitor.controller?.close();
    else visitor.controller?.error(new Error('answer_incomplete'));
    // Only a finished answer that reported its usage is settled. Any other has an unknown cost,
    // and its whole reservation stays counted.
    if (ended && usage) await settleWith(usage);
    else console.error('[chat] usage_unknown');
  })();
  return { text, finished };
}

/**
 * Answers one question, or says why it cannot. Throws only when the ledger itself fails; no call
 * has been made then, and the caller gives the fallback.
 */
export async function askAssistant(
  request: Request, turn: { message: string; history: readonly ChatTurn[] },
): Promise<AssistantReply> {
  const ready = setup(request);
  if (!ready) return { status: 'unavailable' };
  const { provider, database, visitor } = ready;
  const { cookie } = visitor;

  // Still behind setup, so a site with the assistant off stays off. Before admission: the ledger is not touched.
  const sheet = routeQuestion(turn.message, turn.history);
  if (sheet) return { status: 'direct', cookie, text: await sheetAnswer(database, sheet) };

  const admission = await admit(database, visitor, provider.model);
  if (!admission.admitted) return { status: 'limited', reason: admission.reason, resetAt: admission.resetAt, quota: admission.quota, cookie };
  const { quota, reservationId } = admission;

  let summaries = '';
  try {
    summaries = await weeklySummaries(database, [turn.message, ...turn.history.map(entry => entry.content)]);
  } catch {
    // The figures are an extra. Without them the assistant still answers and points to the dashboard.
    console.error('[chat] weekly_summaries_unavailable');
  }
  const messages = buildMessages(turn, summaries);

  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(new Error('chat_timeout')), ANSWER_TIMEOUT_MS);
  try {
    const stream = await createChatClient(provider).chat.completions.create({
      model: provider.model,
      messages,
      stream: true,
      stream_options: { include_usage: true },
      max_completion_tokens: MAX_COMPLETION_TOKENS,
      reasoning_effort: 'low',
    }, { signal: timeout.signal });
    const { text, finished } = relay(stream, usage => settleQuietly(database, reservationId, usage), () => clearTimeout(timer));
    return { status: 'answering', quota, cookie, text, finished };
  } catch (error) {
    clearTimeout(timer);
    const status = (error as { status?: unknown } | null)?.status;
    // A 4xx is the provider refusing the request: nothing was generated, so nothing is owed. Any
    // other failure may have been billed, and keeps its reservation.
    if (typeof status === 'number' && status >= 400 && status < 500) await settleQuietly(database, reservationId, { promptTokens: 0, completionTokens: 0 });
    console.error('[chat] provider_error', { status: typeof status === 'number' ? status : null, code: refusalCode(error) });
    return { status: 'unavailable', quota, cookie };
  }
}

export interface AssistantStatus {
  quota: ChatQuota;
  /** True when the week's budget cannot pay for another answer. */
  budgetSpent: boolean;
  weekReset: string;
  cookie: string;
}

// This is a process-local load bound, not a shared visitor quota. Keep one pool slot available
// for question admission and avoid retaining request identities or queueing status reads.
let statusWindowEnd = 0;
let statusReads = 0;
let statusReading = false;

/** What the visitor has left, a local retry interval, or null when not configured. */
export async function assistantStatus(request: Request): Promise<AssistantStatus | { retryAfter: number } | null> {
  const ready = setup(request);
  if (!ready) return null;
  const now = Date.now();
  if (now >= statusWindowEnd || now < statusWindowEnd - STATUS_READ_LIMIT.windowMs) {
    statusWindowEnd = now + STATUS_READ_LIMIT.windowMs;
    statusReads = 0;
  }
  if (statusReads >= STATUS_READ_LIMIT.count) {
    return { retryAfter: Math.max(1, Math.ceil((statusWindowEnd - now) / 1_000)) };
  }
  if (statusReading) return { retryAfter: 1 };
  statusReads++;
  statusReading = true;
  try {
    return { ...(await readStatus(ready.database, ready.visitor, ready.provider.model)), cookie: ready.visitor.cookie };
  } finally {
    statusReading = false;
  }
}
