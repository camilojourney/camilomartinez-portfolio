import { describe, expect, it } from 'vitest';

import { ask } from '../../../../scripts/chat-eval/ask';
import { localLedgerUrl, type Ledger, type LedgerCall } from '../../../../scripts/chat-eval/ledger';
import { runCases } from '../../../../scripts/chat-eval/run';
import type { EvalCase } from '../../../../scripts/chat-eval/types';
import { worstCaseMicroUsd } from '../policy';

const model = 'openai/gpt-oss-20b';
const base = 'http://127.0.0.1:4393';
const example: EvalCase = {
  id: 'example', kind: 'follow-up', asker: 'Visitor', turns: ['Which project?', 'What does it do?'],
  ideal: 'A portfolio project.', source: [], must: [], mustNot: [],
};

function fixture(cost: number, returnedModel = model) {
  let total = 12_000;
  let calls: LedgerCall[] = [];
  let resets = 0;
  let asks = 0;
  const ledger: Ledger = {
    now: async () => String(asks),
    totalMicroUsd: async () => total,
    callsSince: async () => calls,
    clearQuestionCounts: async () => { resets++; },
    close: async () => {},
  };
  return {
    ledger,
    ask: async () => {
      asks++;
      total += cost;
      calls = [{ model: returnedModel, microUsd: cost, promptTokens: 1, completionTokens: 1 }];
      return { answer: 'A portfolio project.', status: 200, ms: 5, cookie: 'visitor=x' };
    },
    counts: () => ({ asks, resets }),
  };
}

describe('local chat evaluation', () => {
  it('sets aside the worst case before every turn, not just between cases', async () => {
    const cost = worstCaseMicroUsd(model);
    const f = fixture(cost);
    const result = await runCases([example], { ...f, base, limitMicroUsd: cost * 2 - 1 });
    expect(result.ended).toBe('spend_limit');
    expect(result.spentMicroUsd).toBe(cost);
    expect(result.cases[0]?.turns).toHaveLength(1);
    expect(f.counts()).toEqual({ asks: 1, resets: 1 });
  });

  it('does not discard a recorded turn when the budget fits exactly', async () => {
    const cost = worstCaseMicroUsd(model);
    const f = fixture(cost);
    const result = await runCases([example], { ...f, base, limitMicroUsd: cost * 2 });
    expect(result.ended).toBe('finished');
    expect(result.spentMicroUsd).toBe(cost * 2);
    expect(result.cases[0]?.turns).toHaveLength(2);
  });

  it('stops after a mismatched model is reported by the ledger', async () => {
    const f = fixture(500, 'openai/gpt-oss-120b');
    const result = await runCases([example], { ...f, base, limitMicroUsd: 200_000 });
    expect(result.ended).toBe('ledger_error');
    expect(f.counts().asks).toBe(1);
    expect(result.cases[0]?.turns[0]?.microUsd).toBe(500);
  });

  it('never opens a nonlocal or non-disposable ledger', () => {
    expect(() => localLedgerUrl('postgres://user@127.0.0.1/portfolio')).toThrow();
    expect(() => localLedgerUrl('postgres://user@example.com/portfolio_chat_eval_test')).toThrow();
    expect(() => localLedgerUrl('postgres://user@127.0.0.1/portfolio_chat_eval_test?host=example.com')).toThrow();
    expect(localLedgerUrl('postgres://user@127.0.0.1/portfolio_chat_eval_test')).toBe('postgres://user@127.0.0.1/portfolio_chat_eval_test');
  });

  it('reads the visitor SSE protocol, retains the cookie and sends the exact prior conversation', async () => {
    const history = [{ role: 'user' as const, content: 'First question' }, { role: 'assistant' as const, content: 'First answer' }];
    const fetcher: typeof fetch = async (input, init) => {
      expect(String(input)).toBe(base + '/api/chat');
      expect(init?.redirect).toBe('error');
      expect(JSON.parse(String(init?.body))).toEqual({ message: 'Follow-up', conversationHistory: history });
      expect(new Headers(init?.headers).get('cookie')).toBe('visitor=old');
      return new Response('data: {"content":"Next "}\n\ndata: {"content":"answer"}\n\ndata: [DONE]\n\n', {
        headers: { 'content-type': 'text/event-stream', 'set-cookie': 'visitor=new; HttpOnly' },
      });
    };
    expect(await ask(base, 'Follow-up', history, 'visitor=old', fetcher)).toMatchObject({ answer: 'Next answer', status: 200, cookie: 'visitor=new' });
  });

  it('retains an unavailable response as a failure rather than a model answer', async () => {
    const fetcher: typeof fetch = async () => new Response('data: {"content":"Fallback"}\n\ndata: [DONE]\n\n', {
      status: 503, headers: { 'content-type': 'text/event-stream' },
    });
    expect(await ask(base, 'Hello', [], null, fetcher)).toMatchObject({ answer: 'Fallback', error: 'assistant_unavailable', status: 503 });
  });

  it('does not send a question to an external destination', async () => {
    const fetcher: typeof fetch = async () => { throw new Error('should not fetch'); };
    await expect(ask('https://example.com', 'Hello', [], null, fetcher)).rejects.toThrow('loopback');
  });
});
