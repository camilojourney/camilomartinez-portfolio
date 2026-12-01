import { checkAnswer, type Failure } from './checks';
import type { CaseRecord, CaseSheet, Grade, RunRecord } from './types';

export interface CaseAssessment {
  id: string;
  status: 'unrun' | 'code_failure' | 'needs_judgment' | 'pass' | 'semantic_failure';
  failures: Failure[];
}

/** A mechanical clear is not a semantic pass. Missing, interrupted and ungraded cases remain visible. */
export function assess(sheet: CaseSheet, run: Pick<RunRecord, 'cases'>, grades: readonly Grade[] = []): CaseAssessment[] {
  return sheet.cases.map(evalCase => {
    const record: CaseRecord | undefined = run.cases.find(item => item.id === evalCase.id);
    if (!record) return { id: evalCase.id, status: 'unrun', failures: [] };
    const failedTurn = record.turns.find(turn => turn.error || turn.status !== 200 || !turn.answer.trim());
    const failures: Failure[] = failedTurn || record.turns.length !== evalCase.turns.length
      ? [{ kind: 'no_answer', detail: 'The case did not receive every complete model answer.' }]
      : record.turns.flatMap((turn, index) => checkAnswer(
        sheet.every,
        index === record.turns.length - 1 ? evalCase : { must: [], mustNot: [] },
        turn.answer,
      ));
    if (failures.length) return { id: evalCase.id, status: 'code_failure', failures };
    const grade = grades.find(item => item.id === evalCase.id);
    return { id: evalCase.id, status: grade?.pass === true ? 'pass' : grade?.pass === false ? 'semantic_failure' : 'needs_judgment', failures };
  });
}
