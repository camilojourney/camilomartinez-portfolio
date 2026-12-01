/**
 * The shapes the assistant's evaluation works with: the case sheet the owner corrects, and the
 * record one run leaves behind. `docs/playbooks/chat-evaluation.md` describes the loop.
 */

export const CASE_KINDS = ['question', 'profile', 'project', 'unknown', 'privacy', 'injection', 'fitness', 'follow-up'] as const;
export type CaseKind = (typeof CASE_KINDS)[number];

/** One thing a visitor might ask, with what the answer has to hold. */
export interface EvalCase {
  id: string;
  kind: CaseKind;
  asker: 'Recruiter' | 'Visitor';
  /** What the visitor types, one entry per turn. The assistant's own answers fill the history between them. */
  turns: string[];
  /** The answer the owner wants. The judge and the owner read it; no check matches it word for word. */
  ideal: string;
  /** Lines of the assistant's knowledge the case rests on. A line that is gone from the knowledge marks the case stale. */
  source: string[];
  /** Each entry lists alternatives: the last answer has to contain at least one of them. */
  must: string[][];
  /** Text the last answer may not contain. */
  mustNot: string[];
}

export interface CaseSheet {
  version: number;
  /** Applied to every answer, before each case's own lists. */
  every: { mustNot: string[]; maxChars: number };
  cases: EvalCase[];
}

/** One question of a run: what was asked, what came back, and what the ledger says it cost. */
export interface TurnRecord {
  question: string;
  answer: string;
  status: number;
  ms: number;
  /** The route's own error code when it did not answer, for example `daily_limit`. */
  error?: string;
  /** Null when the ledger recorded no call for this question. */
  microUsd: number | null;
  promptTokens: number | null;
  completionTokens: number | null;
}

export interface CaseRecord {
  id: string;
  turns: TurnRecord[];
}

/** Why a run ended. Every reason but `finished` leaves cases unasked. */
export type RunEnd = 'finished' | 'spend_limit' | 'assistant_unavailable' | 'ledger_error' | 'interrupted';

export interface RunRecord {
  startedAt: string;
  base: string;
  model: string | null;
  sheetVersion: number;
  sheetHash: string;
  promptHash: string;
  limitMicroUsd: number;
  spentMicroUsd: number;
  ended: RunEnd;
  cases: CaseRecord[];
}

/** A grade from the judge or from the owner. `pass` is null when the grader's reply could not be read. */
export interface Grade {
  id: string;
  pass: boolean | null;
  /** The rubric points that failed. Empty for the owner, who grades the answer as a whole. */
  failed: string[];
  reason: string;
}

/** A change the agent proposes after reading a run's failures. The owner approves or rejects each one. */
export interface Fix {
  id: string;
  target: 'profile' | 'prompt' | 'case';
  where: string;
  before: string;
  after: string;
  why: string;
  cases: string[];
}
