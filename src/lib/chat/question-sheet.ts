import { CONTEXT_DEPENDENT_FAQ, FAQ_ALSO_ASKED, RECRUITER_FAQ } from '@/data/profile';
import type { ChatTurn } from '@/types/chat';
import type { ChatDatabase } from './accounting';
import { isStale, latestRecordedDay, readWeeklyView, type WeeklySummary } from './charts';
import { normalizeQuestion } from './knowledge';

/**
 * The question sheet: the questions the owner approved, and the ways of asking them he approved,
 * each tied to one answer. A message that matches one exactly (after `normalizeQuestion`) is
 * answered directly: no ledger, no model, no cost. Nothing is guessed. A reworded question that is
 * not on the sheet goes to the model, as before.
 *
 * Most entries are his approved text, word for word. Two are answered from a fixed template filled
 * with the last full week of the approved weekly view (training, habits). Both are specified in
 * docs/decisions/0002-question-sheet.md.
 */

type Kind = 'text' | 'training' | 'habits';
/** Q-24 and Q-29 are the entries answered from the weekly figures. */
const WEEKLY_KIND: Readonly<Record<string, Kind>> = { 'Q-24': 'training', 'Q-29': 'habits' };
/** Q-25 names a category of requests rather than a question anyone asks, so the model answers it. */
const MODEL_ANSWERED_FAQ: ReadonlySet<string> = new Set(['Q-25']);

export interface SheetEntry {
  id: string;
  kind: Kind;
  /** The owner's approved text; for the weekly kinds, the text given when there are no figures to show. */
  text: string;
  /** False when the answer depends on what was said earlier, so it is given directly only as the first message. */
  contextFree: boolean;
}

/** Normalized phrasing to entry. Built once; a phrasing claimed by two entries stops the server loading. */
const SHEET: ReadonlyMap<string, SheetEntry> = (() => {
  const map = new Map<string, SheetEntry>();
  for (const faq of RECRUITER_FAQ) {
    if (MODEL_ANSWERED_FAQ.has(faq.id)) continue;
    const entry: SheetEntry = { id: faq.id, kind: WEEKLY_KIND[faq.id] ?? 'text', text: faq.answer, contextFree: !CONTEXT_DEPENDENT_FAQ.includes(faq.id) };
    for (const phrasing of [faq.question, ...(FAQ_ALSO_ASKED[faq.id] ?? [])]) {
      const key = normalizeQuestion(phrasing);
      const taken = map.get(key);
      if (taken && taken.id !== entry.id) throw new Error(`question sheet: "${phrasing}" is claimed by ${taken.id} and ${entry.id}`);
      map.set(key, entry);
    }
  }
  return map;
})();

/** Every phrasing on the sheet, normalized, with the entry it reaches. For tests and tooling. */
export const sheetPhrasings = (): ReadonlyMap<string, SheetEntry> => SHEET;

/**
 * The entry a message reaches, or null when it goes to the model. A message that depends on
 * context is answered directly only when nothing was said before it.
 */
export function routeQuestion(message: string, history: readonly ChatTurn[]): SheetEntry | null {
  const entry = SHEET.get(normalizeQuestion(message));
  if (!entry) return null;
  return entry.contextFree || history.length === 0 ? entry : null;
}

/** The fixed text of a text entry reached by this message, or null (weekly entries and misses). */
export function approvedFaqAnswer(message: string): string | null {
  const entry = SHEET.get(normalizeQuestion(message));
  return entry?.kind === 'text' ? entry.text : null;
}

// ---- weekly templates

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 86_400_000;
const SHOW_UP_WEEKS = 8;
const TRAINING_BAR = 3;
const MEDITATION_BAR = 1;
const SPREAD_MONTH_WEEKS = 4;
/** Within this many days of his recent average counts as "about" it. */
const ABOUT_AVERAGE = 0.5;
const MIN_WEEKS = 3;

const day = (value: string) => `${MONTHS[Number(value.slice(5, 7)) - 1]} ${Number(value.slice(8, 10))}`;
const addDays = (value: string, days: number) => new Date(Date.parse(`${value}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const plain = (value: number) => String(Math.round(value * 10) / 10);
const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const median = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
};
const present = (values: ReadonlyArray<number | null>): number[] => values.filter((value): value is number => value !== null);
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** Indicator A: in how many of the last weeks he met the bar. Needs at least MIN_WEEKS recorded weeks. */
function showUp(weeks: readonly WeeklySummary[], read: (week: WeeklySummary) => number | null, bar: number): { met: number; of: number } | null {
  const values = present(weeks.slice(-SHOW_UP_WEEKS).map(read));
  return values.length >= MIN_WEEKS ? { met: values.filter(value => value >= bar).length, of: values.length } : null;
}

/** Indicators B and C, on training days. */
function trainingPattern(weeks: readonly WeeklySummary[], last: WeeklySummary): string[] {
  const lines: string[] = [];
  const recent = present(weeks.slice(-SHOW_UP_WEEKS).map(week => week.trainingDays));
  if (recent.length >= MIN_WEEKS) {
    lines.push(`In a typical week he trains ${plain(median(recent))} days, from ${Math.min(...recent)} to ${Math.max(...recent)} over the last ${recent.length} full weeks.`);
  }
  const earlier = present(weeks.slice(0, -1).map(week => week.trainingDays));
  if (last.trainingDays !== null && earlier.length >= MIN_WEEKS) {
    const average = mean(earlier);
    const gap = last.trainingDays - average;
    const way = Math.abs(gap) <= ABOUT_AVERAGE ? 'about' : gap > 0 ? 'above' : 'below';
    lines.push(`Last full week was ${way} his recent average of ${plain(average)} days.`);
  }
  return lines;
}

/** Indicator A for training. */
function trainingShowUp(weeks: readonly WeeklySummary[]): string[] {
  const found = showUp(weeks, week => week.trainingDays, TRAINING_BAR);
  return found ? [`He trained ${TRAINING_BAR} or more days in ${found.met} of the last ${found.of} weeks.`] : [];
}

const SPREADS = [
  { label: 'wake time', short: 'wake', read: (week: WeeklySummary) => week.wakeSpreadMinutes },
  { label: 'workout start', short: 'workout', read: (week: WeeklySummary) => week.workoutSpreadMinutes },
  { label: 'bedtime', short: 'bedtime', read: (week: WeeklySummary) => week.bedtimeSpreadMinutes },
] as const;

/** Indicator E: how far each time moved within the last full week, and within the last four weeks on average. */
function steadiness(weeks: readonly WeeklySummary[], last: WeeklySummary): string[] {
  const week = SPREADS.flatMap(({ label, read }) => (read(last) === null ? [] : [`${label} ±${read(last)} min`]));
  if (!week.length) return [];
  const lines = [`How much his habits moved within the week, as on his Accountability Partner page (± minutes; closer to zero is steadier): ${week.join(', ')}.`];
  const month = SPREADS.flatMap(({ short, read }) => {
    const values = present(weeks.slice(-SPREAD_MONTH_WEEKS).map(read));
    return values.length >= 2 ? [`${short} ±${Math.round(mean(values))}`] : [];
  });
  const span = Math.min(SPREAD_MONTH_WEEKS, weeks.length);
  if (month.length) lines.push(`Averaged over the last ${span} weeks: ${month.join(', ')}.`);
  return lines;
}

const freshness = (weeks: readonly WeeklySummary[], now: Date) => {
  const latest = latestRecordedDay(weeks);
  if (!latest) return 'No recorded day is known, so the figures may be out of date.';
  return isStale(latest, now) ? `The latest recorded day is ${day(latest)}, so the figures may be out of date.` : `The latest recorded day is ${day(latest)}.`;
};

function sportsLine(week: WeeklySummary): string {
  if (!week.sports.length) return 'no sessions recorded';
  return week.sports.map(sport => `${sport.sport} ${plural(sport.sessions, 'session')} (${plain(sport.hours)} h)`).join(' and ');
}

/** The answer to "How has his training been lately?" from the approved weeks, or null when there is no full week to report. */
export function renderTraining(weeks: readonly WeeklySummary[], now: Date): string | null {
  const full = weeks.filter(week => !week.inProgress);
  const last = full.at(-1);
  if (!last || (last.trainingDays === null && last.averageStrain === null && last.averageRecovery === null && !last.sports.length)) return null;
  const trained = last.trainingDays === null ? 'training days were not recorded; ' : `he trained ${plural(last.trainingDays, 'day')}: `;
  const strain = last.averageStrain === null ? 'not recorded' : `${plain(last.averageStrain)} out of 21`;
  const recovery = last.averageRecovery === null ? 'not recorded' : `${plain(last.averageRecovery)}%`;
  return [
    `Last full week (${day(last.weekStart)} to ${day(addDays(last.weekStart, 6))}) ${trained}${sportsLine(last)}.`,
    `Average strain was ${strain} and average recovery ${recovery}.`,
    ...trainingPattern(full, last),
    ...trainingShowUp(full),
    freshness(full, now),
    'More on the [Fitness Dashboard](/apps/fitness-dashboard).',
  ].join(' ');
}

/** The answer to "How consistent are his habits?" from the approved weeks, or null when there is no full week to report. */
export function renderHabits(weeks: readonly WeeklySummary[], now: Date): string | null {
  const full = weeks.filter(week => !week.inProgress);
  const last = full.at(-1);
  if (!last || (last.trainingDays === null && last.meditationCount === null && SPREADS.every(({ read }) => read(last) === null))) return null;
  const trained = last.trainingDays === null ? 'training days were not recorded' : `he trained ${plural(last.trainingDays, 'day')}`;
  const meditation = last.meditationCount === null ? 'meditation was not recorded' : `logged ${plural(last.meditationCount, 'meditation session')}`;
  const trainedBar = showUp(full, week => week.trainingDays, TRAINING_BAR);
  const meditated = showUp(full, week => week.meditationCount, MEDITATION_BAR);
  const showedUp = [
    trainedBar ? `trained ${TRAINING_BAR} or more days in ${trainedBar.met} of the last ${trainedBar.of} weeks` : null,
    meditated ? `meditated at least once in ${meditated.met} of the last ${meditated.of} weeks` : null,
  ].filter((part): part is string => part !== null);
  return [
    `Last full week (${day(last.weekStart)} to ${day(addDays(last.weekStart, 6))}) ${trained} and ${meditation}.`,
    ...steadiness(full, last),
    ...(showedUp.length ? [`He ${showedUp.join(' and ')}.`] : []),
    freshness(full, now),
    'More on the [Accountability Partner](/apps/accountability-partner).',
  ].join(' ');
}

// ---- answering

/** How long a rendered weekly answer is kept, so direct answers, which spend no allowance, cannot hammer the database. */
export const WEEKLY_CACHE_MS = 15 * 60_000;
const cache = new Map<Kind, { at: number; text: string }>();
export const resetSheetCache = () => cache.clear();

/**
 * The text to send for an entry. A text entry is its approved text. A weekly entry is the template
 * over the approved view; with the weekly figures off, an unreadable database or no full week it is
 * the approved text that gives no numbers. Never throws and never touches the ledger or the model.
 */
export async function sheetAnswer(database: ChatDatabase, entry: SheetEntry, now = new Date()): Promise<string> {
  if (entry.kind === 'text') return entry.text;
  const kept = cache.get(entry.kind);
  if (kept && now.getTime() - kept.at < WEEKLY_CACHE_MS) return kept.text;
  try {
    const weeks = await readWeeklyView(database);
    const text = (entry.kind === 'training' ? renderTraining : renderHabits)(weeks, now);
    if (text === null) return entry.text;
    cache.set(entry.kind, { at: now.getTime(), text });
    return text;
  } catch {
    console.error('[chat] weekly_answer_unavailable');
    return entry.text;
  }
}
