import { judgeMessages, readGrade } from './judge';
import type { CaseRecord, EvalCase, Grade } from './types';

/** Exact Claude route enabled in Fleet's local, text-only CLI proxy model table. */
export const JUDGE_MODEL = 'claude-sonnet-5-5';
const JUDGE_URL = 'http://127.0.0.1:8080/v1/chat/completions';

/** One fixed-rubric grade; no tools, retries, external judge endpoints, or edits. */
export async function gradeWithProxy(
  evalCase: EvalCase,
  record: CaseRecord,
  publicFacts: string,
  token: string,
  fetcher: typeof fetch = fetch,
): Promise<Grade> {
  if (!token.trim()) throw new Error('CLI_PROXY_TOKEN is required');
  const response = await fetcher(JUDGE_URL, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(125_000),
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ model: JUDGE_MODEL, messages: judgeMessages(evalCase, record, publicFacts), stream: false }),
  });
  if (!response.ok) return { id: evalCase.id, pass: null, failed: [], reason: `Judge refused the request (HTTP ${response.status}).` };
  const result = await response.json() as { choices?: { message?: { content?: unknown } }[] };
  const content = result.choices?.[0]?.message?.content;
  return readGrade(evalCase.id, typeof content === 'string' ? content : '');
}
