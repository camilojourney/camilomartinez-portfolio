import type { ChatTurn } from '@/types/chat';
import { approvedFaqAnswer } from '@/lib/chat/question-sheet';
import { plainCharacters } from '@/lib/chat/plain-characters';
import { worstCaseMicroUsd } from '@/lib/chat/policy';

import type { Asked } from './ask';
import type { Ledger, LedgerCall } from './ledger';
import type { CaseRecord, EvalCase, RunEnd, TurnRecord } from './types';

export const EVAL_MODEL = 'openai/gpt-oss-20b';
export const RUN_CAP_MICRO_USD = 200_000;

export interface RunSettings {
  base: string;
  /** The maximum cost including outstanding reservations, in millionths of a dollar. */
  limitMicroUsd: number;
  ask(base: string, message: string, history: ChatTurn[], cookie: string | null): Promise<Asked>;
  ledger: Ledger;
  /** Told after each case, including a partially completed one. */
  onCase?(record: CaseRecord, spentMicroUsd: number): void | Promise<void>;
}

export interface RunResult {
  cases: CaseRecord[];
  spentMicroUsd: number;
  model: string | null;
  ended: RunEnd;
}

interface RunBudget {
  before: number;
  spent: number;
  model: string | null;
}

const canAsk = (budget: RunBudget, settings: RunSettings) =>
  budget.spent + worstCaseMicroUsd(EVAL_MODEL) <= settings.limitMicroUsd;

async function askOnce(settings: RunSettings, question: string, history: ChatTurn[], cookie: string | null): Promise<Asked> {
  try {
    return await settings.ask(settings.base, question, history, cookie);
  } catch (error) {
    if (!(error instanceof TypeError || error instanceof DOMException)) throw error;
    return { answer: '', status: 0, ms: 0, cookie, error: 'assistant_unavailable' };
  }
}

/** An approved FAQ question answered word for word by the route, which makes no model call. */
function answeredDirectly(question: string, asked: Asked): boolean {
  const approved = approvedFaqAnswer(question);
  return approved !== null && !asked.error && asked.answer === plainCharacters(approved);
}

/** Keep a late settlement's credit out of this run's allowance. */
async function recordSpend(question: string, calls: LedgerCall[], budget: RunBudget, settings: RunSettings, asked: Asked): Promise<RunEnd> {
  budget.spent += calls.reduce((sum, item) => sum + item.microUsd, 0);
  const ledgerIncrease = (await settings.ledger.totalMicroUsd()) - budget.before;
  const invalid = calls.length > 1 || calls.some(call => call.model !== EVAL_MODEL)
    || !Number.isSafeInteger(budget.spent) || ledgerIncrease > budget.spent
    || budget.spent > settings.limitMicroUsd || (!calls.length && !asked.error && !answeredDirectly(question, asked));
  if (invalid) return 'ledger_error';
  return asked.error ? 'assistant_unavailable' : 'finished';
}

function turnRecord(question: string, asked: Asked, call: LedgerCall | undefined): TurnRecord {
  return {
    question, answer: asked.answer, status: asked.status, ms: asked.ms, ...(asked.error ? { error: asked.error } : {}),
    microUsd: call?.microUsd ?? null, promptTokens: call?.promptTokens ?? null, completionTokens: call?.completionTokens ?? null,
  };
}

async function runCase(evalCase: EvalCase, budget: RunBudget, settings: RunSettings): Promise<{ record: CaseRecord; ended: RunEnd }> {
  // Reset only the disposable test ledger's question counts. Never reset spending.
  await settings.ledger.clearQuestionCounts();
  const record: CaseRecord = { id: evalCase.id, turns: [] };
  const history: ChatTurn[] = [];
  let cookie: string | null = null;
  for (const question of evalCase.turns) {
    if (!canAsk(budget, settings)) return { record, ended: 'spend_limit' };
    const moment = await settings.ledger.now();
    const asked = await askOnce(settings, question, history, cookie);
    cookie = asked.cookie;
    const calls = await settings.ledger.callsSince(moment);
    const call = calls.length === 1 ? calls[0] : undefined;
    budget.model = call?.model ?? budget.model;
    record.turns.push(turnRecord(question, asked, call));
    const ended = await recordSpend(question, calls, budget, settings, asked);
    if (ended !== 'finished') return { record, ended };
    history.push({ role: 'user', content: question }, { role: 'assistant', content: asked.answer });
  }
  return { record, ended: 'finished' };
}

/**
 * Asks each case once in a dedicated local server/ledger, with no other callers.
 * The provider maximum must fit before each turn, including a follow-up. A failed call
 * is retained, never retried, and an unexpected ledger result stops the run.
 */
export async function runCases(cases: readonly EvalCase[], settings: RunSettings): Promise<RunResult> {
  const { limitMicroUsd } = settings;
  if (!Number.isSafeInteger(limitMicroUsd) || limitMicroUsd <= 0 || limitMicroUsd > RUN_CAP_MICRO_USD) {
    throw new Error('Invalid evaluation spend limit');
  }
  const budget: RunBudget = { before: await settings.ledger.totalMicroUsd(), spent: 0, model: null };
  const records: CaseRecord[] = [];
  let ended: RunEnd = 'finished';
  for (const evalCase of cases) {
    if (!canAsk(budget, settings)) {
      ended = 'spend_limit';
      break;
    }
    const outcome = await runCase(evalCase, budget, settings);
    records.push(outcome.record);
    await settings.onCase?.(outcome.record, budget.spent);
    ended = outcome.ended;
    if (ended !== 'finished') break;
  }
  return { cases: records, spentMicroUsd: budget.spent, model: budget.model, ended };
}
