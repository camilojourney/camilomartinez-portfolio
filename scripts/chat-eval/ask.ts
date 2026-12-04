import { readSse } from '@/lib/chat/format';
import type { ChatTurn } from '@/types/chat';

export interface Asked {
  answer: string;
  status: number;
  ms: number;
  error?: string;
  /** The visitor cookie to send with the next turn of the same conversation. */
  cookie: string | null;
}

function localChatUrl(base: string): URL {
  const target = new URL(base);
  if (target.protocol !== 'http:' || !['127.0.0.1', '[::1]'].includes(target.hostname)
    || target.username || target.password || target.pathname !== '/' || target.search || target.hash) {
    throw new Error('The evaluation only sends questions to its loopback chat server');
  }
  return new URL('/api/chat', target);
}

async function answerFrom(response: Response): Promise<Pick<Asked, 'answer' | 'error'>> {
  if (!response.headers.get('content-type')?.includes('text/event-stream')) {
    const body = (await response.json().catch(() => ({}))) as { error?: unknown };
    return { answer: '', error: typeof body.error === 'string' ? body.error : `http_${response.status}` };
  }
  let answer = '';
  let error: string | undefined;
  try {
    await readSse(response, event => {
      if (event.content) answer += event.content;
      if (event.error) error = event.error;
    });
  } catch (failure) {
    error = failure instanceof Error ? failure.message : 'unreadable_stream';
  }
  // The route streams its fallback text with a 503: words came back, but not from the model.
  if (response.status === 503) error ??= 'assistant_unavailable';
  return { answer, error };
}

/** Asks one question through the real route, as the widget does, and reads the streamed answer to its end. */
export async function ask(base: string, message: string, history: ChatTurn[], cookie: string | null, fetcher: typeof fetch = fetch): Promise<Asked> {
  const target = localChatUrl(base);
  const started = Date.now();
  const response = await fetcher(target, {
    redirect: 'error',
    signal: AbortSignal.timeout(120_000),
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: JSON.stringify({ message, conversationHistory: history }),
  });
  const given = response.headers.get('set-cookie')?.split(';')[0];
  return { ...await answerFrom(response), status: response.status, ms: Date.now() - started, cookie: given ?? cookie };
}
