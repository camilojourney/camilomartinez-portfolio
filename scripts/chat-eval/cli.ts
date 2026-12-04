import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

import { KNOWLEDGE_BASE } from '@/lib/chat/knowledge';
import { SYSTEM_PROMPT } from '@/lib/chat/prompt';
import { RECRUITER_FAQ } from '@/data/profile';

import { ask } from './ask';
import { sheetProblems } from './checks';
import { draftCases } from './draft';
import { openLedger, localLedgerUrl } from './ledger';
import { EVAL_MODEL, RUN_CAP_MICRO_USD, runCases } from './run';
import { CASE_KINDS, type CaseSheet, type RunRecord } from './types';

const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const object = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === 'string' && !!item.trim());

function validQuestions(value: Record<string, unknown>): boolean {
  return typeof value.ideal === 'string' && !!value.ideal.trim()
    && strings(value.turns) && value.turns.length >= 1 && value.turns.length <= 3;
}

function validExpectations(value: Record<string, unknown>): boolean {
  return strings(value.source) && strings(value.mustNot)
    && Array.isArray(value.must) && value.must.every(item => strings(item) && item.length > 0);
}

function validCase(value: unknown): boolean {
  return object(value) && typeof value.id === 'string' && !!value.id.trim()
    && CASE_KINDS.some(kind => kind === value.kind)
    && (value.asker === 'Recruiter' || value.asker === 'Visitor')
    && validQuestions(value) && validExpectations(value);
}

function validGlobalChecks(value: unknown): boolean {
  return object(value) && strings(value.mustNot) && typeof value.maxChars === 'number'
    && Number.isSafeInteger(value.maxChars) && value.maxChars > 0;
}

export function parseSheet(raw: unknown): CaseSheet {
  if (!object(raw) || !Number.isSafeInteger(raw.version) || !validGlobalChecks(raw.every)
    || !Array.isArray(raw.cases) || !raw.cases.length || !raw.cases.every(validCase)) {
    throw new Error('Invalid evaluation case sheet');
  }
  return raw as unknown as CaseSheet;
}

async function loadSheet(path: string, heldOut = false) {
  const raw = await readFile(path, 'utf8');
  const sheet = parseSheet(JSON.parse(raw));
  const expected = heldOut ? [] : RECRUITER_FAQ.map(entry => entry.question);
  const problems = sheetProblems(sheet, KNOWLEDGE_BASE, expected);
  if (problems.length) throw new Error(problems.join('\n'));
  return { sheet, hash: digest(raw) };
}

async function execute() {
  const [command, file, output, approval] = process.argv.slice(2);
  if (!file) throw new Error('Usage: cli.ts draft <file> | validate <file> | run <file> <output> --approved');
  if (command === 'draft') {
    await writeFile(file, json(draftCases()), { flag: 'wx', mode: 0o600 });
    return;
  }
  if (!['validate', 'run', 'holdout'].includes(command ?? '')) throw new Error('Unknown evaluation command');
  const { sheet, hash } = await loadSheet(file, command === 'holdout');
  console.log(`Validated ${sheet.cases.length} cases (sha256 ${hash})`);
  if (command === 'validate') return;
  if (!output || approval !== '--approved') throw new Error('Explicit run approval and a new output file are required');
  await runApproved(sheet, hash, output);
}

async function runApproved(sheet: CaseSheet, hash: string, output: string) {
  // The caller must have received explicit approval for this run, and start a dedicated
  // local server through the blessed launcher with exactly this ledger and model.
  const base = process.env.CHAT_EVAL_BASE;
  if (!base || process.env.CHAT_GROQ_MODEL !== EVAL_MODEL) throw new Error('Set CHAT_EVAL_BASE and the approved evaluation model');
  const url = localLedgerUrl(process.env.CHAT_EVAL_DATABASE_URL);
  if (url !== localLedgerUrl(process.env.CHAT_DATABASE_URL)) throw new Error('The evaluation and chat must use the same dedicated ledger');
  const ledger = openLedger(url);
  const record: RunRecord = {
    startedAt: new Date().toISOString(), base, model: null, sheetVersion: sheet.version,
    sheetHash: hash, promptHash: digest(SYSTEM_PROMPT), limitMicroUsd: RUN_CAP_MICRO_USD,
    spentMicroUsd: 0, ended: 'interrupted', cases: [],
  };
  try {
    await writeFile(output, json(record), { flag: 'wx', mode: 0o600 });
    const result = await runCases(sheet.cases, {
      base, limitMicroUsd: RUN_CAP_MICRO_USD, ledger, ask,
      onCase: async (item, spent) => {
        record.cases.push(item);
        record.spentMicroUsd = spent;
        await writeFile(output, json(record));
        console.log(`Recorded ${record.cases.length}/${sheet.cases.length}; counted ${spent} micro-dollars`);
      },
    });
    Object.assign(record, result);
    await writeFile(output, json(record));
  } finally {
    await ledger.close();
  }
}

if (process.argv[1]?.endsWith('/cli.ts')) {
  execute().catch(error => {
    // Do not print a dependency error that could contain database credentials or answer text.
    console.error(error instanceof Error && /^(Usage:|Unknown evaluation command|Invalid evaluation case sheet|Explicit run approval|Set CHAT_EVAL_BASE|The evaluation and chat)/.test(error.message)
      ? error.message : 'Evaluation stopped. Inspect the local inputs and saved partial record.');
    process.exitCode = 1;
  });
}
