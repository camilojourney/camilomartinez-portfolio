import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_SUGGESTIONS, RECRUITER_FAQ } from '@/data/profile';
import type { Admission } from '../accounting';

/**
 * The assistant between its two boundaries: the ledger and the model provider. Both are replaced
 * here by fakes that record what they were asked, so these tests show the order and the conditions
 * of a call. The ledger's own arithmetic and locking are tested on a real Postgres in
 * ledger.db.test.ts, and nothing here calls a real model.
 */

const steps: string[] = [];
const ledger = {
  admit: vi.fn<(...args: unknown[]) => Promise<Admission>>(),
  settle: vi.fn<(...args: unknown[]) => Promise<void>>(),
  readStatus: vi.fn(),
};
const create = vi.fn();
const clients: unknown[] = [];

vi.mock('../accounting', () => ({
  chatDatabase: (env: Record<string, string | undefined> = process.env) => (env.CHAT_DATABASE_URL ? { connect: vi.fn() } : null),
  admit: (...args: unknown[]) => (steps.push('admit'), ledger.admit(...args)),
  settle: (...args: unknown[]) => (steps.push('settle'), ledger.settle(...args)),
  readStatus: (...args: unknown[]) => ledger.readStatus(...args),
}));
vi.mock('../provider', async importOriginal => ({
  ...(await importOriginal<typeof import('../provider')>()),
  createChatClient: (provider: unknown) => {
    clients.push(provider);
    return { chat: { completions: { create: (...args: unknown[]) => (steps.push('call'), create(...args)) } } };
  },
}));
vi.mock('../charts', async importOriginal => ({
  ...(await importOriginal<typeof import('../charts')>()),
  weeklySummaries: vi.fn(async () => ''),
  readWeeklyView: vi.fn(async () => []),
}));

import { readWeeklyView, weeklySummaries } from '../charts';
import { askAssistant, assistantStatus } from '../assistant';
import { GET } from '@/app/api/chat/route';
import { STATUS_READ_LIMIT } from '../policy';

const quota = { remainingDay: 9, remainingWeek: 29, dayReset: '2026-12-01T00:00:00.000Z', weekReset: '2026-12-07T00:00:00.000Z' };
const admitted: Admission = { admitted: true, reservationId: 'reservation-1', quota };
const turn = { message: 'Which project took the longest?', history: [] };
const request = () => new Request('https://example.test/api/chat', { method: 'POST' });

type Chunk = { choices: Array<{ delta?: { content?: string }; finish_reason?: string | null }>; usage?: unknown; x_groq?: unknown };
const word = (content: string): Chunk => ({ choices: [{ delta: { content } }] });
const END: Chunk = { choices: [{ delta: {}, finish_reason: 'stop' }] };
const usage = (prompt_tokens: number, completion_tokens: number): Chunk => ({ choices: [], usage: { prompt_tokens, completion_tokens } });

async function* streamOf(chunks: Chunk[], failAfter?: Error) {
  for (const chunk of chunks) yield chunk;
  if (failAfter) throw failAfter;
}

async function readAll(text: ReadableStream<string>): Promise<string> {
  const reader = text.getReader();
  let all = '';
  for (let next = await reader.read(); !next.done; next = await reader.read()) all += next.value;
  return all;
}

beforeEach(() => {
  vi.stubEnv('CHAT_GROQ_API_KEY', 'test-key');
  vi.stubEnv('CHAT_GROQ_MODEL', 'openai/gpt-oss-20b');
  vi.stubEnv('CHAT_DATABASE_URL', 'postgres://ledger.invalid/chat');
  vi.stubEnv('CHAT_VISITOR_SECRET', 'a-test-secret-of-at-least-32-chars');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  ledger.admit.mockResolvedValue(admitted);
  ledger.settle.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetAllMocks();
  steps.length = 0;
  clients.length = 0;
});

describe('when the assistant is not set up', () => {
  it.each(['CHAT_GROQ_API_KEY', 'CHAT_GROQ_MODEL', 'CHAT_DATABASE_URL', 'CHAT_VISITOR_SECRET'])('is unavailable without %s, and touches neither ledger nor model', async missing => {
    vi.stubEnv(missing, '');
    expect(await askAssistant(request(), turn)).toEqual({ status: 'unavailable' });
    expect(await assistantStatus(request())).toBeNull();
    expect(steps).toEqual([]);
    expect(clients).toEqual([]);
  });

  it('does not borrow the key other tools use', async () => {
    vi.stubEnv('CHAT_GROQ_API_KEY', '');
    vi.stubEnv('GROQ_API_KEY', 'the-social-tool-key');
    vi.stubEnv('OPENAI_API_KEY', 'another-key');
    expect(await askAssistant(request(), turn)).toEqual({ status: 'unavailable' });
    expect(clients).toEqual([]);
  });
});

describe('approved FAQ questions are answered without a model', () => {
  const modelAnswered = ['Q-25'];
  const weekly = ['Q-24', 'Q-29'];

  it.each(RECRUITER_FAQ.filter(entry => !modelAnswered.includes(entry.id) && !weekly.includes(entry.id)))('returns $id word for word and touches neither ledger, charts nor model', async ({ question, answer }) => {
    const reply = await askAssistant(request(), { message: question, history: [] });
    expect(reply).toEqual({ status: 'direct', cookie: expect.stringMatching(/^chat_visitor=/), text: answer });
    expect(steps).toEqual([]);
    expect(clients).toEqual([]);
    expect(weeklySummaries).not.toHaveBeenCalled();
    expect(readWeeklyView).not.toHaveBeenCalled();
  });

  it.each(RECRUITER_FAQ.filter(entry => weekly.includes(entry.id)))('answers $id from the sheet with no figures, never touching ledger or model', async ({ question, answer }) => {
    const reply = await askAssistant(request(), { message: question, history: [] });
    expect(reply).toEqual({ status: 'direct', cookie: expect.stringMatching(/^chat_visitor=/), text: answer });
    expect(steps).toEqual([]);
    expect(clients).toEqual([]);
  });

  it('answers every chip directly', async () => {
    for (const message of CHAT_SUGGESTIONS) {
      expect((await askAssistant(request(), { message, history: [] })).status).toBe('direct');
    }
    expect(steps).toEqual([]);
  });

  it('sends a context-dependent question to the model once the conversation has begun', async () => {
    create.mockResolvedValue(streamOf([word('Which project?'), END, usage(10, 1)]));
    const history = [{ role: 'user' as const, content: 'Tell me about Invoz' }, { role: 'assistant' as const, content: 'Invoz helps people be understood at work.' }];
    const reply = await askAssistant(request(), { message: 'Can I see the code?', history });
    expect(reply.status).toBe('answering');
    if (reply.status === 'answering') await reply.finished;
    expect(steps).toEqual(['admit', 'call', 'settle']);
  });

  it.each(RECRUITER_FAQ.filter(entry => modelAnswered.includes(entry.id)))('sends $id through admission and the model', async ({ question }) => {
    create.mockResolvedValue(streamOf([word('Not published here.'), END, usage(10, 1)]));
    const reply = await askAssistant(request(), { message: question, history: [] });
    expect(reply.status).toBe('answering');
    if (reply.status === 'answering') await reply.finished;
    expect(steps).toEqual(['admit', 'call', 'settle']);
  });

  it('sends a near-miss paraphrase through admission and the model', async () => {
    create.mockResolvedValue(streamOf([word('Entry level.'), END, usage(10, 1)]));
    const reply = await askAssistant(request(), { message: 'What is his seniority level?', history: [] });
    expect(reply.status).toBe('answering');
    if (reply.status === 'answering') await reply.finished;
    expect(steps).toEqual(['admit', 'call', 'settle']);
  });

  it('stays unavailable when the assistant is off, even for an approved question', async () => {
    vi.stubEnv('CHAT_GROQ_API_KEY', '');
    expect(await askAssistant(request(), { message: RECRUITER_FAQ[0].question, history: [] })).toEqual({ status: 'unavailable' });
  });
});

describe('admission comes before every call', () => {
  it('asks the ledger first, calls the model once, then settles what the provider reported', async () => {
    create.mockResolvedValue(streamOf([word('Six '), word('projects.'), END, usage(3_000, 120)]));

    const reply = await askAssistant(request(), turn);
    if (reply.status !== 'answering') throw new Error(`expected an answer, got ${reply.status}`);
    expect(await readAll(reply.text)).toBe('Six projects.');
    await reply.finished;

    expect(steps).toEqual(['admit', 'call', 'settle']);
    expect(ledger.admit).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ visitorKey: expect.any(String), addressKey: expect.any(String) }), 'openai/gpt-oss-20b');
    expect(ledger.settle).toHaveBeenCalledWith(expect.anything(), 'reservation-1', { promptTokens: 3_000, completionTokens: 120 });
    expect(reply.quota).toEqual(quota);
    expect(reply.cookie).toMatch(/^chat_visitor=/);
  });

  it('sends a bounded request with no tools, to the assistant\'s own key and model', async () => {
    create.mockResolvedValue(streamOf([word('Hi'), END, usage(10, 1)]));
    const reply = await askAssistant(request(), turn);
    if (reply.status === 'answering') await reply.finished;

    expect(clients).toEqual([{ apiKey: 'test-key', model: 'openai/gpt-oss-20b' }]);
    const [body, options] = create.mock.calls[0]!;
    expect(body).toMatchObject({ model: 'openai/gpt-oss-20b', stream: true, stream_options: { include_usage: true }, max_completion_tokens: 500 });
    expect(Object.keys(body).sort()).toEqual(['max_completion_tokens', 'messages', 'model', 'reasoning_effort', 'stream', 'stream_options']);
    expect(options.signal).toBeInstanceOf(AbortSignal);
    expect(body.messages.at(-1)).toEqual({ role: 'user', content: 'Which project took the longest?' });
  });

  it('does not call the model when the ledger refuses', async () => {
    ledger.admit.mockResolvedValue({ admitted: false, reason: 'weekly_budget', resetAt: quota.weekReset, quota });
    expect(await askAssistant(request(), turn)).toMatchObject({ status: 'limited', reason: 'weekly_budget', resetAt: quota.weekReset, quota });
    expect(steps).toEqual(['admit']);
    expect(clients).toEqual([]);
    expect(weeklySummaries).not.toHaveBeenCalled();
  });

  it('does not call the model when the ledger fails', async () => {
    ledger.admit.mockRejectedValue(new Error('connection refused'));
    await expect(askAssistant(request(), turn)).rejects.toThrow('connection refused');
    expect(steps).toEqual(['admit']);
    expect(clients).toEqual([]);
    expect(weeklySummaries).not.toHaveBeenCalled();
  });

  it('answers without the weekly figures when they cannot be read', async () => {
    vi.mocked(weeklySummaries).mockRejectedValueOnce(new Error('permission denied'));
    create.mockResolvedValue(streamOf([word('Hi'), END, usage(10, 1)]));
    const reply = await askAssistant(request(), turn);
    expect(reply.status).toBe('answering');
    if (reply.status === 'answering') await reply.finished;
    expect(create.mock.calls[0]![0].messages).toHaveLength(2);
  });
});

describe('what is released after a call', () => {
  const answer = async () => {
    const reply = await askAssistant(request(), turn);
    if (reply.status !== 'answering') throw new Error(`expected an answer, got ${reply.status}`);
    return reply;
  };

  it('reads usage from where Groq puts it', async () => {
    create.mockResolvedValue(streamOf([word('Hi'), { ...END, x_groq: { usage: { prompt_tokens: 2_000, completion_tokens: 50 } } }]));
    await (await answer()).finished;
    expect(ledger.settle).toHaveBeenCalledWith(expect.anything(), 'reservation-1', { promptTokens: 2_000, completionTokens: 50 });
  });

  it('keeps the whole reservation when the provider reports no usage', async () => {
    create.mockResolvedValue(streamOf([word('Complete answer.'), END]));
    const reply = await answer();
    expect(await readAll(reply.text)).toBe('Complete answer.');
    await reply.finished;
    expect(ledger.settle).not.toHaveBeenCalled();
  });

  it('keeps the whole reservation when the answer is cut off, and tells the visitor', async () => {
    create.mockResolvedValue(streamOf([word('Half an '), usage(3_000, 5)], new Error('socket hang up')));
    const reply = await answer();
    await expect(readAll(reply.text)).rejects.toThrow('answer_incomplete');
    await reply.finished;
    expect(ledger.settle).not.toHaveBeenCalled();
  });

  it('settles a finished call even when the visitor left before the end', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>(resolve => { release = resolve; });
    create.mockResolvedValue((async function* () {
      yield word('First ');
      await gate;
      yield word('second.');
      yield END;
      yield usage(3_000, 40);
    })());

    const reply = await answer();
    const reader = reply.text.getReader();
    expect((await reader.read()).value).toBe('First ');
    await reader.cancel();
    release();
    await reply.finished;

    expect(ledger.settle).toHaveBeenCalledWith(expect.anything(), 'reservation-1', { promptTokens: 3_000, completionTokens: 40 });
  });

  it('gives up on an answer after 20 seconds and keeps the whole reservation', async () => {
    vi.useFakeTimers();
    try {
      create.mockImplementation(async (_body: unknown, options: { signal: AbortSignal }) => (async function* () {
        yield word('Slow ');
        await new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(options.signal.reason)));
      })());
      const reply = await answer();
      const reading = readAll(reply.text);
      const outcome = reading.then(() => 'answered', () => 'cut off');

      await vi.advanceTimersByTimeAsync(19_999);
      expect(create.mock.calls[0]![1].signal.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);

      expect(await outcome).toBe('cut off');
      await reply.finished;
      expect(ledger.settle).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('releases the reservation when the provider refuses the request outright', async () => {
    create.mockRejectedValue(Object.assign(new Error('rate limited'), { status: 429 }));
    expect(await askAssistant(request(), turn)).toMatchObject({ status: 'unavailable', quota });
    expect(ledger.settle).toHaveBeenCalledWith(expect.anything(), 'reservation-1', { promptTokens: 0, completionTokens: 0 });
  });

  it('logs why the provider refused by its short code only, never its message', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      create.mockRejectedValue(Object.assign(new Error('Incorrect API key provided: gsk_secret'), { status: 401, code: 'invalid_api_key' }));
      await askAssistant(request(), turn);
      expect(logged).toHaveBeenCalledWith('[chat] provider_error', { status: 401, code: 'invalid_api_key' });

      // A code that is not a plain identifier could carry anything, so it is dropped.
      create.mockRejectedValue(Object.assign(new Error('refused'), { status: 400, code: 'key gsk_secret was refused' }));
      await askAssistant(request(), turn);
      expect(logged).toHaveBeenLastCalledWith('[chat] provider_error', { status: 400, code: null });
      expect(JSON.stringify(logged.mock.calls)).not.toContain('gsk_secret');
    } finally {
      logged.mockRestore();
    }
  });

  it.each([
    ['a server error', Object.assign(new Error('bad gateway'), { status: 502 })],
    ['a dropped connection', new Error('fetch failed')],
    ['a timeout', Object.assign(new Error('aborted'), { name: 'AbortError' })],
  ])('keeps the whole reservation after %s, because the call may have been billed', async (_name, failure) => {
    create.mockRejectedValue(failure);
    expect(await askAssistant(request(), turn)).toMatchObject({ status: 'unavailable', quota });
    expect(ledger.settle).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledOnce();
  });

  it('still answers the visitor when settling fails, and never retries the call', async () => {
    ledger.settle.mockRejectedValue(new Error('connection refused'));
    create.mockResolvedValue(streamOf([word('Done.'), END, usage(10, 2)]));
    const reply = await answer();
    expect(await readAll(reply.text)).toBe('Done.');
    await expect(reply.finished).resolves.toBeUndefined();
    expect(create).toHaveBeenCalledOnce();
  });
});

describe('what a visitor has left', () => {
  it('reports the ledger\'s status with the visitor\'s cookie', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.UTC(2030, 0, 1));
    ledger.readStatus.mockResolvedValue({ quota, budgetSpent: false, weekReset: quota.weekReset });
    expect(await assistantStatus(request())).toEqual({ quota, budgetSpent: false, weekReset: quota.weekReset, cookie: expect.stringMatching(/^chat_visitor=/) });
    expect(ledger.readStatus).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ visitorKey: expect.any(String) }), 'openai/gpt-oss-20b');
  });

  it('admits only the configured number of status reads in a window and recovers at reset', async () => {
    const now = Date.UTC(2030, 0, 2);
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now);
    const get = () => GET(new Request('https://example.test/api/chat'));
    ledger.readStatus.mockResolvedValue({ quota, budgetSpent: false, weekReset: quota.weekReset });
    for (let i = 0; i < STATUS_READ_LIMIT.count; i++) {
      const response = await get();
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ quota, limit: null });
    }
    const limited = await get();
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBe('10');
    expect(limited.headers.get('cache-control')).toBe('no-store');
    expect(ledger.readStatus).toHaveBeenCalledTimes(STATUS_READ_LIMIT.count);
    expect(ledger.admit).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();

    vi.stubEnv('CHAT_GROQ_API_KEY', '');
    expect((await get()).status).toBe(503);
    vi.stubEnv('CHAT_GROQ_API_KEY', 'test-key');
    clock.mockReturnValue(now + STATUS_READ_LIMIT.windowMs);
    expect((await get()).status).toBe(200);
    expect(ledger.readStatus).toHaveBeenCalledTimes(STATUS_READ_LIMIT.count + 1);

    ledger.readStatus.mockRejectedValueOnce(new Error('connection refused'));
    expect((await get()).status).toBe(503);
    expect((await get()).status).toBe(200);
  });
});
