import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_SUGGESTIONS, CONTEXT_DEPENDENT_FAQ, FAQ_ALSO_ASKED, RECRUITER_FAQ } from '@/data/profile';
import type { ChatDatabase } from '../accounting';
import type { WeeklySummary } from '../charts';
import { normalizeQuestion } from '../knowledge';
import {
  WEEKLY_CACHE_MS, renderHabits, renderTraining, resetSheetCache, routeQuestion, sheetAnswer, sheetPhrasings,
} from '../question-sheet';

vi.mock('../charts', async importOriginal => ({ ...(await importOriginal<typeof import('../charts')>()), readWeeklyView: vi.fn() }));
import { readWeeklyView } from '../charts';

const database = { connect: vi.fn() } as unknown as ChatDatabase;
const faq = (id: string) => RECRUITER_FAQ.find(entry => entry.id === id)!;

describe('the sheet itself', () => {
  it('maps every phrasing to exactly one entry, and the question itself to its own entry', () => {
    const seen = new Map<string, string>();
    for (const entry of RECRUITER_FAQ) {
      for (const phrasing of [entry.question, ...(FAQ_ALSO_ASKED[entry.id] ?? [])]) {
        const key = normalizeQuestion(phrasing);
        expect(seen.get(key) ?? entry.id, phrasing).toBe(entry.id);
        seen.set(key, entry.id);
      }
    }
  });

  it('lists alternates only for real entries that the model does not answer', () => {
    for (const id of Object.keys(FAQ_ALSO_ASKED)) {
      expect(RECRUITER_FAQ.map(entry => entry.id), id).toContain(id);
      expect(id).not.toBe('Q-25');
    }
  });

  it('puts every suggestion chip on the sheet', () => {
    for (const chip of CHAT_SUGGESTIONS) expect(routeQuestion(chip, []), chip).not.toBeNull();
    expect(routeQuestion(CHAT_SUGGESTIONS[0], [])?.id).toBe('Q-13');
    expect(routeQuestion(CHAT_SUGGESTIONS[1], [])?.id).toBe('Q-15');
    expect(routeQuestion(CHAT_SUGGESTIONS[2], [])?.id).toBe('Q-02');
  });

  it('marks only the code question as depending on context', () => {
    expect([...new Set(sheetPhrasings().values())].filter(entry => !entry.contextFree).map(entry => entry.id)).toEqual([...CONTEXT_DEPENDENT_FAQ]);
  });
});

describe('routing', () => {
  const first: never[] = [];
  it.each([
    ['What roles are you open to?', 'Q-02'],
    ['what roles are you open to', 'Q-02'],
    ['  WHAT ROLES ARE YOU OPEN TO???  ', 'Q-02'],
    ['Is he junior or senior?', 'Q-03'],
    ['Where is he based?', 'Q-05'],
    ['Do you know Rust?', 'Q-12'],
    ['How can I contact you?', 'Q-22'],
    ['How has your training been lately?', 'Q-24'],
    ['How consistent is his training?', 'Q-24'],
    ['What are his habits?', 'Q-29'],
    ['How consistent are his habits?', 'Q-29'],
    ['Can I see his code?', 'Q-27'],
    ['Does he have any AI experience from a company he worked for?', 'Q-08'],
    ['Did he ever do AI work at a job, or only on his own?', 'Q-08'],
    ['How many years of AI experience does he have?', 'Q-07'],
    ['Does he need a work visa?', 'Q-06'],
    ['Can he work remotely?', 'Q-05'],
    ['Which programming languages does he know?', 'Q-10'],
    ['Does a person check what Syncloom writes before it goes out?', 'Q-14'],
    ['Has he done any freelance or client projects?', 'Q-16'],
    ['Which university did he graduate from?', 'Q-17'],
    ['Can I try out Invoz?', 'Q-26'],
    ['How consistent is his meditation?', 'Q-29'],
    ['Is he consistent with meditation?', 'Q-29'],
    ['Does he meditate regularly?', 'Q-29'],
    ['Is he training more or less than usual?', 'Q-24'],
  ])('sends %j to %s', (message, id) => {
    expect(routeQuestion(message, first)?.id).toBe(id);
  });

  // Near misses: each sounds like a sheet question but would get a wrong or misleading answer.
  it.each([
    'How has his training been compared to last year?',
    'How did he train on Tuesday?',
    'What is his HRV?',
    'How has his sleep been?',
    'How many miles did he run last week?',
    'Does he write Rust?',
    'Has he worked at an AI company?',
    'What languages does he know?',
    'What roles are you open to? And the salary?',
    'Is he senior?',
    'Can he work in the US without a work visa?',
    'Can he write Rust code by hand?',
    'What was his week?',
    '',
    'Anything private or off the subject (his age, his address, his HRV, a joke)',
  ])('sends %j to the model', message => {
    expect(routeQuestion(message, first)).toBeNull();
  });

  it('answers a context-free question mid-conversation but not the code question', () => {
    const history = [{ role: 'user' as const, content: 'Tell me about Invoz' }, { role: 'assistant' as const, content: 'It helps people be understood.' }];
    expect(routeQuestion('What level is he?', history)?.id).toBe('Q-03');
    expect(routeQuestion('Can I see the code?', history)).toBeNull();
    expect(routeQuestion('Can I see the code?', first)?.id).toBe('Q-27');
  });
});

// ---- weekly templates, over synthetic weeks (Sunday starts, oldest first; the last is in progress)

function week(index: number, over: Partial<WeeklySummary> = {}): WeeklySummary {
  const start = new Date(Date.UTC(2026, 8, 13) + index * 7 * 86_400_000).toISOString().slice(0, 10);
  const end = new Date(Date.UTC(2026, 8, 13) + (index * 7 + 6) * 86_400_000).toISOString().slice(0, 10);
  return {
    weekStart: start, inProgress: false, trainingDays: 3, meditationCount: 2, sports: [{ sport: 'running', sessions: 2, hours: 1.5 }],
    averageStrain: 10, averageRecovery: 60, averageWakeHour: 6.75, averageWorkoutHour: 17.5, averageBedtimeHour: 23.25,
    wakeSpreadMinutes: 20, workoutSpreadMinutes: 30, bedtimeSpreadMinutes: 25, observedThrough: end, ...over,
  };
}
const TRAIN = [3, 4, 2, 3, 5, 3, 3, 2, 4, 4, 3, 4];
const MEDITATE = [2, 3, 1, 4, 0, 1, 3, 5, 2, 3, 2, 3];
// 12 full weeks, then the week in progress. The last full week starts Nov 29 and ends Dec 5.
const synthetic = (over: Partial<WeeklySummary> = {}): WeeklySummary[] => [
  ...TRAIN.map((days, i) => week(i, { trainingDays: days, meditationCount: MEDITATE[i]!, ...(i === 11 ? over : {}) })),
  week(12, { inProgress: true, trainingDays: 1, observedThrough: '2026-12-06' }),
];
const NOW = new Date('2026-12-07T12:00:00Z');

describe('the training answer', () => {
  it('reports the last full week, never the week in progress, with the indicators', () => {
    const text = renderTraining(synthetic(), NOW)!;
    expect(text).toContain('Last full week (Nov 29 to Dec 5) he trained 4 days: running 2 sessions (1.5 h).');
    expect(text).toContain('Average strain was 10 out of 21 and average recovery 60%.');
    expect(text).toContain('In a typical week he trains 3.5 days, from 2 to 5 over the last 8 full weeks.');
    expect(text).toContain('Last full week was above his recent average of 3.3 days.');
    expect(text).toContain('He trained 3 or more days in 7 of the last 8 weeks.');
    expect(text).toContain('More on the [Fitness Dashboard](/apps/fitness-dashboard).');
    expect(text).not.toMatch(/\b1 day\b/); // the in-progress week is not reported
  });

  it('says "about" within half a day of his average and "below" under it', () => {
    expect(renderTraining(synthetic({ trainingDays: 3 }), NOW)).toContain('about his recent average');
    expect(renderTraining(synthetic({ trainingDays: 1 }), NOW)).toContain('below his recent average');
  });

  it('never shows an unrecorded value as zero', () => {
    const text = renderTraining(synthetic({ trainingDays: null, averageStrain: null, sports: [] }), NOW)!;
    expect(text).toContain('training days were not recorded; no sessions recorded.');
    expect(text).toContain('Average strain was not recorded and average recovery 60%.');
    expect(text).not.toMatch(/\b0 (days|sessions)\b/);
  });

  it('says the figures may be out of date once the latest day is old', () => {
    expect(renderTraining(synthetic(), new Date('2026-12-30T00:00:00Z'))).toMatch(/may be out of date/);
    expect(renderTraining(synthetic(), NOW)).not.toMatch(/out of date/);
  });

  it('counts the week in progress for freshness, so a full week ending days ago is not called old', () => {
    // Last full week ends Dec 5, the week in progress has data through Dec 6: on Dec 8 the figures are 2.5 days old.
    const later = new Date('2026-12-08T12:00:00Z');
    expect(renderTraining(synthetic(), later)).toContain('The latest recorded day is Dec 6.');
    expect(renderTraining(synthetic(), later)).not.toMatch(/out of date/);
    expect(renderHabits(synthetic(), later)).toContain('The latest recorded day is Dec 6.');
    expect(renderHabits(synthetic(), later)).not.toMatch(/out of date/);
  });

  it('drops an indicator that has too few weeks instead of inventing one', () => {
    const text = renderTraining(synthetic().slice(-3), NOW)!;
    expect(text).not.toContain('In a typical week');
    expect(text).not.toContain('of the last');
  });

  it('gives null when there is no full week to report', () => {
    expect(renderTraining([], NOW)).toBeNull();
    expect(renderTraining([week(0, { inProgress: true })], NOW)).toBeNull();
    expect(renderTraining(synthetic({ trainingDays: null, averageStrain: null, averageRecovery: null, sports: [] }).slice(-2), NOW)).toBeNull();
  });
});

describe('the habits answer', () => {
  it('speaks in ± minutes, for the week and the last four weeks, and shows no clock times', () => {
    const text = renderHabits(synthetic({ wakeSpreadMinutes: 17, workoutSpreadMinutes: 34, bedtimeSpreadMinutes: 28 }), NOW)!;
    expect(text).toContain('(± minutes; closer to zero is steadier): wake time ±17 min, workout start ±34 min, bedtime ±28 min.');
    expect(text).toContain('Averaged over the last 4 weeks: wake ±19, workout ±31, bedtime ±26.');
    expect(text).toContain('he trained 4 days and logged 3 meditation sessions');
    expect(text).toContain('He trained 3 or more days in 7 of the last 8 weeks and meditated at least once in 7 of the last 8 weeks.');
    expect(text).toContain('[Accountability Partner](/apps/accountability-partner)');
    expect(text).not.toMatch(/\d{2}:\d{2}/);
    expect(text).not.toMatch(/HRV|sleep performance/i);
  });

  it('leaves out a spread that was not recorded', () => {
    const text = renderHabits(synthetic({ wakeSpreadMinutes: null }), NOW)!;
    expect(text).not.toContain('wake time ±');
    expect(text).toContain('workout start ±30 min, bedtime ±25 min');
  });

  it('names the weeks it really averaged when fewer than four exist', () => {
    expect(renderHabits(synthetic().slice(0, 3), NOW)).toContain('Averaged over the last 3 weeks');
  });

  it('gives null when nothing about the last full week was recorded', () => {
    const empty = { trainingDays: null, meditationCount: null, wakeSpreadMinutes: null, workoutSpreadMinutes: null, bedtimeSpreadMinutes: null };
    expect(renderHabits([week(0, empty)], NOW)).toBeNull();
  });
});

describe('answering from the sheet', () => {
  beforeEach(() => { resetSheetCache(); vi.mocked(readWeeklyView).mockReset(); vi.spyOn(console, 'error').mockImplementation(() => undefined); });
  afterEach(() => vi.restoreAllMocks());
  const entry = (id: string) => routeQuestion(faq(id).question, [])!;

  it('gives a text entry word for word and never reads the database', async () => {
    expect(await sheetAnswer(database, entry('Q-03'), NOW)).toBe(faq('Q-03').answer);
    expect(readWeeklyView).not.toHaveBeenCalled();
  });

  it('fills the template from the view', async () => {
    vi.mocked(readWeeklyView).mockResolvedValue(synthetic());
    expect(await sheetAnswer(database, entry('Q-24'), NOW)).toContain('he trained 4 days');
  });

  it.each([
    ['the weekly figures are off', () => vi.mocked(readWeeklyView).mockResolvedValue([])],
    ['there is no full week', () => vi.mocked(readWeeklyView).mockResolvedValue([week(0, { inProgress: true })])],
    ['the database cannot be read', () => vi.mocked(readWeeklyView).mockRejectedValue(new Error('down'))],
  ])('gives the approved no-numbers text when %s', async (_name, arrange) => {
    arrange();
    expect(await sheetAnswer(database, entry('Q-24'), NOW)).toBe(faq('Q-24').answer);
    expect(faq('Q-24').answer).not.toMatch(/\d/);
  });

  it('keeps a rendered answer for 15 minutes, then reads again', async () => {
    vi.mocked(readWeeklyView).mockResolvedValue(synthetic());
    await sheetAnswer(database, entry('Q-24'), NOW);
    await sheetAnswer(database, entry('Q-24'), new Date(NOW.getTime() + WEEKLY_CACHE_MS - 1));
    expect(readWeeklyView).toHaveBeenCalledTimes(1);
    await sheetAnswer(database, entry('Q-24'), new Date(NOW.getTime() + WEEKLY_CACHE_MS));
    expect(readWeeklyView).toHaveBeenCalledTimes(2);
  });

  it('does not keep the fallback, so figures appear as soon as they can be read', async () => {
    vi.mocked(readWeeklyView).mockResolvedValueOnce([]).mockResolvedValue(synthetic());
    expect(await sheetAnswer(database, entry('Q-24'), NOW)).toBe(faq('Q-24').answer);
    expect(await sheetAnswer(database, entry('Q-24'), NOW)).toContain('he trained');
  });

  it('keeps the two weekly entries apart in the cache', async () => {
    vi.mocked(readWeeklyView).mockResolvedValue(synthetic());
    expect(await sheetAnswer(database, entry('Q-29'), NOW)).toContain('Accountability Partner');
    expect(await sheetAnswer(database, entry('Q-24'), NOW)).toContain('Fitness Dashboard');
  });
});
