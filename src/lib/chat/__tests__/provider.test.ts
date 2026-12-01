import { afterEach, describe, expect, it, vi } from 'vitest';

import { chatProvider, createChatClient } from '../provider';

/**
 * What actually leaves the server for Groq. The network is replaced here, so these tests make no
 * call and need no key: they read the one request the client would have sent.
 */

interface Sent {
  url: string;
  headers: Headers;
  body: Record<string, unknown>;
}

/** Replaces the network with one that answers every request with `status`, and records what was sent. */
function network(status: number, body: unknown): Sent[] {
  const sent: Sent[] = [];
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    sent.push({ url: request.url, headers: request.headers, body: await request.json() as Record<string, unknown> });
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  });
  return sent;
}

const provider = { apiKey: 'not-a-real-key', model: 'openai/gpt-oss-20b' };
const ask = () => createChatClient(provider).chat.completions.create({ model: provider.model, messages: [{ role: 'user', content: 'Hi' }] });

afterEach(() => vi.unstubAllGlobals());

describe('the assistant\'s provider settings', () => {
  it('needs both its own key and a model, and has no default for either', () => {
    expect(chatProvider({ CHAT_GROQ_API_KEY: ' key ', CHAT_GROQ_MODEL: ' openai/gpt-oss-20b ' })).toEqual({ apiKey: 'key', model: 'openai/gpt-oss-20b' });
    expect(chatProvider({ CHAT_GROQ_API_KEY: 'key' })).toBeNull();
    expect(chatProvider({ CHAT_GROQ_MODEL: 'openai/gpt-oss-20b' })).toBeNull();
    expect(chatProvider({ CHAT_GROQ_API_KEY: '  ', CHAT_GROQ_MODEL: 'openai/gpt-oss-20b' })).toBeNull();
  });

  it('never borrows another route\'s key', () => {
    expect(chatProvider({ GROQ_API_KEY: 'social-tool-key', OPENAI_API_KEY: 'backend-key', AI_PROXY_API_KEY: 'proxy-key', CHAT_GROQ_MODEL: 'openai/gpt-oss-20b' })).toBeNull();
  });
});

describe('the request the assistant sends', () => {
  it('goes to Groq\'s chat endpoint with the key as a bearer token', async () => {
    const sent = network(200, { id: 'x', object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', content: 'Hello' }, finish_reason: 'stop' }] });

    await ask();

    expect(sent).toHaveLength(1);
    expect(sent[0]!.url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(sent[0]!.headers.get('authorization')).toBe('Bearer not-a-real-key');
    expect(sent[0]!.body).toMatchObject({ model: 'openai/gpt-oss-20b', messages: [{ role: 'user', content: 'Hi' }] });
  });

  it.each([401, 429, 500, 503])('is sent once and never repeated when Groq answers %i', async (status) => {
    const sent = network(status, { error: { message: 'refused', type: 'error' } });

    await expect(ask()).rejects.toMatchObject({ status });

    // A repeat would be a second call that the ledger never admitted.
    expect(sent).toHaveLength(1);
  });
});
