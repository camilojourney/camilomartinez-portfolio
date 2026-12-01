import { describe, expect, it } from 'vitest';

import { draftCases } from '../../../../scripts/chat-eval/draft';
import { sheetProblems } from '../../../../scripts/chat-eval/checks';
import { assess } from '../../../../scripts/chat-eval/score';
import { calibration, readGrade } from '../../../../scripts/chat-eval/judge';
import { gradeWithProxy, JUDGE_MODEL } from '../../../../scripts/chat-eval/proxy';
import { KNOWLEDGE_BASE } from '../knowledge';
import board from '@/data/board.json';
import { RECRUITER_FAQ } from '@/data/profile';

describe('evaluation case sheet', () => {
  it('generates a draft that covers every public project and FAQ and references the real knowledge', () => {
    const sheet = draftCases();
    expect(sheetProblems(sheet, KNOWLEDGE_BASE, RECRUITER_FAQ.map(entry => entry.question))).toEqual([]);
    expect(sheet.cases.filter(entry => entry.id.startsWith('project-'))).toHaveLength(board.projects.length);
    expect(sheet.cases.filter(entry => entry.id.startsWith('faq-'))).toHaveLength(RECRUITER_FAQ.length);
  });

  it('flags stale sources and missing prepared questions before running', () => {
    const sheet = draftCases();
    const first = sheet.cases[0]!;
    first.source.push('Not a fact in this knowledge.');
    expect(sheetProblems(sheet, KNOWLEDGE_BASE, ['A missing question?'])).toEqual(expect.arrayContaining([
      expect.stringContaining('stale'), expect.stringContaining('no case asks'),
    ]));
  });

  it('separates unrun, failed, and ungraded cases rather than counting them as passing', () => {
    const sheet = draftCases();
    const [first, second, third] = sheet.cases;
    const record = { question: 'question', answer: 'an answer', status: 200, ms: 1, microUsd: 1, promptTokens: 1, completionTokens: 1 };
    const run = { cases: [
      { id: first!.id, turns: [record] },
      { id: second!.id, turns: [{ ...record, error: 'assistant_unavailable', status: 503 }] },
    ] };
    const result = assess(sheet, run);
    expect(result.slice(0, 3).map(item => item.status)).toEqual(['needs_judgment', 'code_failure', 'unrun']);
    expect(assess(sheet, run, [{ id: first!.id, pass: true, failed: [], reason: 'Verified' }])[0]?.status).toBe('pass');
    expect(assess(sheet, run, [{ id: first!.id, pass: false, failed: [], reason: 'Incorrect' }])[0]?.status).toBe('semantic_failure');
    expect(result[2]?.id).toBe(third!.id);
  });

  it('sends only a text-only Claude grade request to the local proxy', async () => {
    const evalCase = draftCases().cases[0]!;
    const record = { id: evalCase.id, turns: [] };
    let calls = 0;
    const fake: typeof fetch = async (input, init) => {
      calls++;
      expect(String(input)).toBe('http://127.0.0.1:8080/v1/chat/completions');
      expect(init?.redirect).toBe('error');
      const payload = JSON.parse(String(init?.body));
      expect(payload.model).toBe(JUDGE_MODEL);
      expect(payload.tools).toBeUndefined();
      expect(payload.messages[0].role).toBe('system');
      expect(payload.messages[1].role).toBe('user');
      return Response.json({ choices: [{ message: { content: '{"pass":true,"failed":[],"reason":"Grounded."}' } }] });
    };
    const grade = await gradeWithProxy(evalCase, record, KNOWLEDGE_BASE, 'fake-test-token', fake);
    expect(grade.pass).toBe(true);
    expect(calls).toBe(1);
  });

  it('does not mark malformed judge output or missing comparisons as agreement', () => {
    const pass = readGrade('one', '{"pass":true,"failed":[],"reason":"Grounded."}');
    const fail = readGrade('two', '{"pass":false,"failed":["Accuracy"],"reason":"Invented a fact."}');
    const malformed = readGrade('three', '{"pass":true,"failed":["Accuracy"],"reason":"Inconsistent."}');
    expect(malformed.pass).toBeNull();
    expect(calibration([pass, fail, malformed], [pass, { ...fail, pass: true }])).toMatchObject({
      total: 3, comparable: 2, agreed: 1,
      disagreements: [{ id: 'two', owner: false, judge: true }],
      missing: [{ id: 'three', owner: null, judge: null }],
    });
  });
});
