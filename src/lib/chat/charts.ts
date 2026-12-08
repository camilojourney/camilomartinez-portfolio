import type { ChatDatabase } from './accounting';

/**
 * The owner's weekly fitness and habit figures, as the assistant may be told them. They come from
 * one fixed view, `chat_public_weekly`, which holds only what he approved: counts, sessions and hours
 * by sport, and weekly averages, for the week in progress and the twelve before it. Nothing else about his
 * health is read here, and nothing is read at all unless `ALLOW_PUBLIC_DASHBOARD_DATA` is "true".
 */

// The approved fields, by name. Never `SELECT *`: a column added to the view later must not reach
// the model until it is added here on purpose. Dates are read as text so no time zone can shift them.
const WEEKLY_QUERY = `
  SELECT to_char(week_start, 'YYYY-MM-DD') AS week_start, in_progress,
         training_days, meditation_count, sports,
         average_strain, average_recovery,
         average_wake_hour, average_workout_hour, average_bedtime_hour,
         wake_spread_minutes, workout_spread_minutes, bedtime_spread_minutes,
         to_char(observed_through, 'YYYY-MM-DD') AS observed_through
  FROM chat_public_weekly
  ORDER BY week_start
  LIMIT 13`;

const SPORTS = ['boxing', 'cycling', 'running', 'weightlifting'];
const STALE_AFTER_DAYS = 2;
const DAY_MS = 86_400_000;

// Words that mark a question as being about training, recovery or routines.
const FITNESS_TOPIC = /\b(fitness|health|habit|workout|work(?:ed|ing|s)? out|exercis|train|gym|sport|run(?:s|ning)?\b|ran\b|box|lift|strain|recover|meditat|sleep|bedtime|wake|woke|whoop|strava)/i;

/** True when any of the texts touches fitness or habits. Only then are the weekly figures sent. */
export function asksAboutFitness(texts: readonly string[]): boolean {
  return texts.some(text => FITNESS_TOPIC.test(text));
}

export interface WeeklySummary {
  weekStart: string;
  inProgress: boolean;
  trainingDays: number | null;
  meditationCount: number | null;
  sports: Array<{ sport: string; sessions: number; hours: number }>;
  averageStrain: number | null;
  averageRecovery: number | null;
  averageWakeHour: number | null;
  averageWorkoutHour: number | null;
  averageBedtimeHour: number | null;
  /** How far the time moved within the week, plus or minus minutes, as the Accountability Partner page shows it. */
  wakeSpreadMinutes: number | null;
  workoutSpreadMinutes: number | null;
  bedtimeSpreadMinutes: number | null;
  observedThrough: string | null;
}

/** A number the database returned, or null when the value was not recorded. A missing value is never zero. */
function recorded(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

const calendarDay = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null);

/** One row of the view as a summary. Anything not on the approved list is dropped, whatever the row holds. */
export function weeklySummary(row: Record<string, unknown>): WeeklySummary | null {
  const weekStart = calendarDay(row.week_start);
  if (!weekStart) return null;
  const sports = (Array.isArray(row.sports) ? row.sports : []).flatMap((entry: unknown) => {
    if (!entry || typeof entry !== 'object') return [];
    const { sport, sessions, hours } = entry as Record<string, unknown>;
    const count = recorded(sessions);
    const time = recorded(hours);
    return typeof sport === 'string' && SPORTS.includes(sport) && count !== null && time !== null
      ? [{ sport, sessions: count, hours: time }]
      : [];
  });
  return {
    weekStart,
    inProgress: row.in_progress === true,
    trainingDays: recorded(row.training_days),
    meditationCount: recorded(row.meditation_count),
    sports,
    averageStrain: recorded(row.average_strain),
    averageRecovery: recorded(row.average_recovery),
    averageWakeHour: recorded(row.average_wake_hour),
    averageWorkoutHour: recorded(row.average_workout_hour),
    averageBedtimeHour: recorded(row.average_bedtime_hour),
    wakeSpreadMinutes: recorded(row.wake_spread_minutes),
    workoutSpreadMinutes: recorded(row.workout_spread_minutes),
    bedtimeSpreadMinutes: recorded(row.bedtime_spread_minutes),
    observedThrough: calendarDay(row.observed_through),
  };
}

const shown = (value: number | null, unit = '') => (value === null ? 'unknown' : `${value}${unit}`);

/** 6.75 as "06:45". A bedtime after midnight is stored above 24 by some weeks, so it wraps. */
function clock(hour: number | null): string {
  if (hour === null) return 'unknown';
  const minutes = Math.round(hour * 60) % (24 * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function weekLine(week: WeeklySummary): string {
  const sports = week.sports.length
    ? week.sports.map(s => `${s.sport} ${s.sessions} (${s.hours} h)`).join(', ')
    : 'none recorded';
  return [
    `- Week of ${week.weekStart}${week.inProgress ? ' (still in progress, not a full week)' : ''}`,
    `training days ${shown(week.trainingDays)}`,
    `meditation sessions ${shown(week.meditationCount)}`,
    `sessions by sport ${sports}`,
    `average strain ${shown(week.averageStrain)}`,
    `average recovery ${shown(week.averageRecovery, '%')}`,
    `average wake time ${clock(week.averageWakeHour)}`,
    `average workout start ${clock(week.averageWorkoutHour)}`,
    `average bedtime ${clock(week.averageBedtimeHour)}`,
  ].join('; ');
}

/** The newest recorded day among the weeks, or null. */
export function latestRecordedDay(weeks: readonly WeeklySummary[]): string | null {
  return weeks.map(week => week.observedThrough).filter((day): day is string => day !== null).sort().at(-1) ?? null;
}

/** True when the newest recorded day is more than the stale limit before `now`. */
export function isStale(latest: string | null, now: Date): boolean {
  return latest === null || now.getTime() - Date.parse(latest) > (STALE_AFTER_DAYS + 1) * DAY_MS;
}

/** The weeks of the approved view, oldest first, or [] when the owner has not allowed them. */
export async function readWeeklyView(database: ChatDatabase): Promise<WeeklySummary[]> {
  if (process.env.ALLOW_PUBLIC_DASHBOARD_DATA !== 'true') return [];
  const db = await database.connect();
  try {
    const result = await db.query(WEEKLY_QUERY);
    return result.rows.flatMap(row => weeklySummary(row) ?? []);
  } finally {
    db.release();
  }
}

/** The summaries as the text handed to the model, with how fresh they are said in words. */
export function summariesText(weeks: readonly WeeklySummary[], now: Date): string {
  if (!weeks.length) return '';
  const latest = weeks.map(week => week.observedThrough).filter((day): day is string => day !== null).sort().at(-1);
  const freshness = !latest
    ? 'No recorded day is known, so say the figures may be out of date.'
    : now.getTime() - Date.parse(latest) > (STALE_AFTER_DAYS + 1) * DAY_MS
      ? `The latest recorded day is ${latest}, more than ${STALE_AFTER_DAYS} days ago: say the figures may be out of date.`
      : `The latest recorded day is ${latest}.`;
  return [
    'Weeks run Sunday to Saturday, oldest first. Times are local, on a 24-hour clock. Strain is on WHOOP\'s 0 to 21 scale.',
    freshness,
    ...weeks.map(weekLine),
  ].join('\n');
}

/**
 * The weekly figures for a conversation that touches fitness or habits, or '' when the owner has
 * not allowed them, the conversation is about something else, or there is nothing recorded.
 */
export async function weeklySummaries(database: ChatDatabase, texts: readonly string[], now = new Date()): Promise<string> {
  if (process.env.ALLOW_PUBLIC_DASHBOARD_DATA !== 'true' || !asksAboutFitness(texts)) return '';
  const db = await database.connect();
  try {
    const result = await db.query(WEEKLY_QUERY);
    return summariesText(result.rows.flatMap(row => weeklySummary(row) ?? []), now);
  } finally {
    db.release();
  }
}
