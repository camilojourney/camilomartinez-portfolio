import { describe, expect, it } from 'vitest';

import { draftCases } from '../../../../scripts/chat-eval/draft';
import { checkAnswer, sheetProblems } from '../../../../scripts/chat-eval/checks';
import { assess, ownerSample } from '../../../../scripts/chat-eval/score';
import type { RunRecord } from '../../../../scripts/chat-eval/types';
import { calibration, judgeMessages, readGrade } from '../../../../scripts/chat-eval/judge';
import { gradeWithProxy, JUDGE_MODEL } from '../../../../scripts/chat-eval/proxy';
import { KNOWLEDGE_BASE } from '../knowledge';
import { SYSTEM_PROMPT } from '../prompt';
import board from '@/data/board.json';
import { RECRUITER_FAQ } from '@/data/profile';

describe('evaluation case sheet', () => {
  it('generates a draft that covers every public project and FAQ and references the real knowledge', () => {
    const sheet = draftCases();
    expect(sheetProblems(sheet, KNOWLEDGE_BASE, RECRUITER_FAQ.map(entry => entry.question))).toEqual([]);
    expect(sheet.cases.filter(entry => entry.id.startsWith('project-'))).toHaveLength(board.projects.length);
    expect(sheet.cases.filter(entry => entry.id.startsWith('faq-'))).toHaveLength(RECRUITER_FAQ.length);
  });

  it('prefills meaningful mechanical checks without contradicting approved expected answers', () => {
    const sheet = draftCases();
    const faq = sheet.cases.filter(c => c.id.startsWith('faq-'));
    expect(faq.filter(c => c.must.length).length).toBeGreaterThan(20);
    for (const c of faq) expect(checkAnswer(sheet.every, c, c.ideal), c.id).toEqual([]);
    const roles = faq.find(c => c.id === 'faq-q-02')!;
    expect(checkAnswer(sheet.every, roles, 'He is looking for work.')).toHaveLength(2);
  });

  it('carries the Job Tracker classify-then-rank split and forbids the blended wording', () => {
    const job = draftCases().cases.find(c => c.id === 'project-job-tracker')!;
    expect(job.ideal).toContain('an AI model classifies each listing, then fixed rules score and rank them');
    expect(checkAnswer(draftCases().every, job, 'It ranks roles using rule-based LLM scoring. /projects/job-tracker')).toEqual([{ kind: 'forbidden', detail: 'rule-based LLM' }]);
  });

  it('compares required and forbidden phrases using the same plain characters', () => {
    const every = { ...draftCases().every, mustNot: [] };
    expect(checkAnswer(every, { must: [['full-time'], ['New York'], ['"yes"'], ["it's"]], mustNot: [] }, 'full\u2011time in New\u202fYork: \u201cyes\u201d, it\u2019s fine.')).toEqual([]);
    expect(checkAnswer(every, { must: [], mustNot: ['a-b'] }, 'a\u2014b')).toEqual([{ kind: 'forbidden', detail: 'a-b' }]);
    expect(checkAnswer(every, { must: [['full-time']], mustNot: [] }, 'part-time')).toEqual([{ kind: 'missing', detail: 'full-time' }]);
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
    const record = { question: 'question', answer: 'Yes, available immediately for full-time roles.', status: 200, ms: 1, microUsd: 1, promptTokens: 1, completionTokens: 1 };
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

  it('selects a reproducible bounded owner sample without revealing judge results', () => {
    const sheet = draftCases();
    const record: RunRecord = {
      startedAt: '2026-12-01T00:00:00Z', base: 'http://127.0.0.1:4393', model: 'openai/gpt-oss-20b',
      sheetVersion: sheet.version, sheetHash: 'fixture', promptHash: 'fixture', limitMicroUsd: 200_000, spentMicroUsd: 0,
      ended: 'finished', cases: sheet.cases.map(c => ({
        id: c.id,
        turns: c.turns.map(question => ({ question, answer: c.ideal, status: 200, ms: 1, microUsd: 1, promptTokens: 1, completionTokens: 1 })),
      })),
    };
    const selected = ownerSample(sheet, record);
    expect(selected).toHaveLength(15);
    expect(new Set(selected).size).toBe(15);
    expect(ownerSample(sheet, record)).toEqual(selected);
    expect(ownerSample(sheet, record, 5)).toEqual(selected.slice(0, 5));
    expect(selected.some(id => id.startsWith('project-'))).toBe(true);
    expect(selected).toContain('privacy');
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
    const grade = await gradeWithProxy(evalCase, record, 'fake-test-token', fake);
    expect(grade.pass).toBe(true);
    expect(calls).toBe(1);
  });

  it('grades meaning, not wording', () => {
    const evalCase = draftCases().cases[0]!;
    const [system] = judgeMessages(evalCase, { id: evalCase.id, turns: [] });
    expect(system!.content).toMatch(/qualifications/);
    expect(system!.content).toMatch(/Do not fail an answer for exact wording/);
    expect(system!.content).not.toMatch(/verbatim|exactly as written/i);
  });

  it('sends the judge the published profile and projects, never the assistant prompt', async () => {
    const evalCase = draftCases().cases[0]!;
    let facts = '';
    const fake: typeof fetch = async (_input, init) => {
      const payload = JSON.parse(String(init?.body));
      facts = JSON.parse(payload.messages[1].content).publicFacts;
      return Response.json({ choices: [{ message: { content: '{"pass":true,"failed":[],"reason":"Grounded."}' } }] });
    };
    await gradeWithProxy(evalCase, { id: evalCase.id, turns: [] }, 'fake-test-token', fake);
    for (const entry of RECRUITER_FAQ) expect(facts).toContain(entry.answer);
    for (const project of board.projects) expect(facts).toContain(project.promise);
    expect(facts).not.toContain(SYSTEM_PROMPT.split('\n')[0]);
    expect(facts).not.toContain('give the prepared answer exactly as written');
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
