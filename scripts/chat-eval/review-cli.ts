import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

import { SYSTEM_PROMPT } from '@/lib/chat/prompt';
import { parseSheet } from './cli';
import { judgeFacts } from './judge';
import { gradeWithProxy } from './proxy';
import { reviewPage } from './review';
import { assess } from './score';
import type { CaseSheet, Fix, Grade, RunRecord } from './types';

const hash = (text: string) => createHash('sha256').update(text).digest('hex');
const load = async <T>(path: string): Promise<T> => JSON.parse(await readFile(path, 'utf8')) as T;
const save = (path: string, text: string) => writeFile(path, text, { flag: 'wx', mode: 0o600 });

async function checkedRun(sheet: CaseSheet, sheetHash: string, path: string): Promise<RunRecord> {
  const run = await load<RunRecord>(path);
  if (run.sheetHash !== sheetHash || run.promptHash !== hash(SYSTEM_PROMPT)) throw new Error('Run, case sheet or prompt revision differs');
  for (const record of run.cases) {
    const evalCase = sheet.cases.find(item => item.id === record.id);
    if (!evalCase || record.turns.some((turn, index) => turn.question !== evalCase.turns[index])) {
      throw new Error('Recorded questions do not match the sheet');
    }
  }
  return run;
}

async function grade(sheet: CaseSheet, run: RunRecord, output: string) {
  const token = process.env.CLI_PROXY_TOKEN;
  if (!token) throw new Error('CLI_PROXY_TOKEN is required');
  const pending = assess(sheet, run).filter(item => item.status === 'needs_judgment');
  const grades: Grade[] = [];
  await save(output, '[]\n');
  for (const item of pending) {
    const evalCase = sheet.cases.find(value => value.id === item.id)!;
    const record = run.cases.find(value => value.id === item.id)!;
    grades.push(await gradeWithProxy(evalCase, record, judgeFacts(), token));
    await writeFile(output, JSON.stringify(grades, null, 2) + '\n');
  }
  console.log(`Recorded ${grades.length} independent Claude grades`);
}

async function execute() {
  const [mode, sheetPath, runPath, output, judgePath, ownerPath, fixesPath] = process.argv.slice(2);
  if (!sheetPath || !runPath) throw new Error('Usage: review-cli.ts cases <sheet> <html> | grades <sheet> <run> <html> | judge <sheet> <run> <grades.json> | results <sheet> <run> <html> <judge.json> <owner.json> [fixes.json]');
  const raw = await readFile(sheetPath, 'utf8');
  const sheet = parseSheet(JSON.parse(raw));
  if (mode === 'cases') {
    await save(runPath, reviewPage({ mode: 'cases', sheet }));
    return;
  }
  if (!output) throw new Error('Output path required');
  const run = await checkedRun(sheet, hash(raw), runPath);
  if (mode === 'grades' || mode === 'spot') await save(output, reviewPage({ mode: 'grades', sheet, run, sampleSize: mode === 'spot' ? 5 : 15 }));
  else if (mode === 'judge') await grade(sheet, run, output);
  else if (mode === 'results') await results(sheet, run, output, judgePath, ownerPath, fixesPath);
  else throw new Error('Unknown review mode or missing inputs');
}

async function results(sheet: CaseSheet, run: RunRecord, output: string, judgePath?: string, ownerPath?: string, fixesPath?: string) {
  if (!judgePath || !ownerPath) throw new Error('Unknown review mode or missing inputs');
  await save(output, reviewPage({ mode: 'results', sheet, run,
    judge: await load<Grade[]>(judgePath), owner: await load<Grade[]>(ownerPath),
    fixes: fixesPath ? await load<Fix[]>(fixesPath) : [],
  }));
}

execute().catch(error => {
  console.error(error instanceof Error && /^(Usage:|Output path required|Unknown review mode|Run, case sheet|Recorded questions|CLI_PROXY_TOKEN)/.test(error.message)
    ? error.message : 'Review stopped. Check local input and any saved partial grades.');
  process.exitCode = 1;
});
