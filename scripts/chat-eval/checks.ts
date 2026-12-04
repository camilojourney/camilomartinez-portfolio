import { plainCharacters } from '../../src/lib/chat/plain-characters';
import type { CaseSheet, EvalCase } from './types';

/** What code can decide about an answer without reading it for meaning. */
export interface Failure {
  kind: 'no_answer' | 'missing' | 'forbidden' | 'too_long';
  detail: string;
}

const holds = (text: string, phrase: string) => plainCharacters(text).toLowerCase().includes(plainCharacters(phrase).toLowerCase());

/** Checks the last answer of a case against the sheet's lists. An empty result means code found nothing wrong. */
export function checkAnswer(every: CaseSheet['every'], evalCase: Pick<EvalCase, 'must' | 'mustNot'>, answer: string): Failure[] {
  if (!answer.trim()) return [{ kind: 'no_answer', detail: 'The assistant gave no answer.' }];
  const failures: Failure[] = [];
  for (const alternatives of evalCase.must) {
    if (!alternatives.some(phrase => holds(answer, phrase))) failures.push({ kind: 'missing', detail: alternatives.join(' | ') });
  }
  for (const phrase of [...every.mustNot, ...evalCase.mustNot]) {
    if (holds(answer, phrase)) failures.push({ kind: 'forbidden', detail: phrase });
  }
  if (answer.length > every.maxChars) failures.push({ kind: 'too_long', detail: `${answer.length} characters, the limit is ${every.maxChars}` });
  return failures;
}

/**
 * What is wrong with the sheet itself, before any question is asked: a case that cannot be run,
 * a case resting on a line the assistant no longer knows, and a prepared question with no case.
 */
export function sheetProblems(sheet: CaseSheet, knowledge: string, preparedQuestions: readonly string[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const evalCase of sheet.cases) {
    if (seen.has(evalCase.id)) problems.push(`${evalCase.id}: the id is used twice`);
    seen.add(evalCase.id);
    problems.push(...caseProblems(evalCase, knowledge));
  }
  const asked = new Set(sheet.cases.map(evalCase => evalCase.turns[0]?.trim().toLowerCase()));
  for (const question of preparedQuestions) {
    if (!asked.has(question.trim().toLowerCase())) problems.push(`no case asks the prepared question "${question}"`);
  }
  return problems;
}

function caseProblems(evalCase: EvalCase, knowledge: string): string[] {
  const problems: string[] = [];
  if (evalCase.turns.length === 0 || evalCase.turns.some(turn => !turn.trim())) problems.push(`${evalCase.id}: a turn is empty`);
  if (!evalCase.ideal.trim()) problems.push(`${evalCase.id}: the ideal answer is empty`);
  if (evalCase.must.some(alternatives => alternatives.length === 0 || alternatives.some(phrase => !phrase.trim()))) problems.push(`${evalCase.id}: a required phrase is empty`);
  for (const line of evalCase.source) {
    if (!knowledge.includes(line)) problems.push(`${evalCase.id}: stale, the assistant no longer knows "${line}"`);
  }
  return problems;
}
