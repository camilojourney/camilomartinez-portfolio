import { createHash } from 'node:crypto';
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

/** Reproducible, blind sample for the owner's calibration run (15) and later spot checks (5).
 * Round-robin through the case kinds so a long FAQ list does not crowd out other behaviors.
 */
export function ownerSample(sheet: CaseSheet, run: RunRecord, count = 15): string[] {
  const pending = new Set(assess(sheet, run).filter(item => item.status === 'needs_judgment').map(item => item.id));
  const ordered = sheet.cases.filter(item => pending.has(item.id)).map(item => ({
    item, rank: createHash('sha256').update(run.sheetHash + item.id).digest('hex'),
  })).sort((a, b) => a.rank.localeCompare(b.rank));
  const groups = new Map<string, string[]>();
  for (const { item } of ordered) {
    const group = groups.get(item.kind) ?? [];
    group.push(item.id);
    groups.set(item.kind, group);
  }
  const ids: string[] = [];
  while (ids.length < count) {
    let added = false;
    for (const group of groups.values()) {
      const id = group.shift();
      if (id) { ids.push(id); added = true; }
      if (ids.length >= count) break;
    }
    if (!added) break;
  }
  return ids;
}
