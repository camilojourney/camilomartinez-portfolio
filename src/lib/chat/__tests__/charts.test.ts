import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ChatDatabase } from '../accounting';
import { asksAboutFitness, summariesText, weeklySummaries, weeklySummary } from '../charts';

/** A row as the view returns it, with every approved field filled in. */
const row = {
  week_start: '2026-11-22', in_progress: false, training_days: 4, meditation_count: 3,
  sports: [{ sport: 'boxing', sessions: 2, hours: 2.5 }, { sport: 'running', sessions: 1, hours: 0.8 }],
  average_strain: '12.4', average_recovery: '63', average_wake_hour: '6.75', average_workout_hour: '18.50',
  average_bedtime_hour: '23.25', wake_spread_minutes: 21, workout_spread_minutes: '34', bedtime_spread_minutes: 28, observed_through: '2026-11-28',
};

/** A database that records what it was asked and answers every query with the same rows. */
function database(rows: Record<string, unknown>[] = [row]) {
  const queries: string[] = [];
  const release = vi.fn();
  const fake: ChatDatabase = {
    connect: async () => ({ query: async (text: string) => (queries.push(text), { rows }), release }),
  };
  return { fake, queries, release };
}

afterEach(() => vi.unstubAllEnvs());

describe('which questions get the weekly figures', () => {
  it('recognises questions about training, recovery and routines', () => {
    for (const question of [
      'How many workouts did you do last week?', 'what time do you wake up', 'Do you meditate?', 'How is your recovery?',
      'did you run this week', 'How much do you box?', 'Tell me about your WHOOP data', 'what is your bedtime',
      'What was his week?', 'How was last month?', 'How is his meditation consistency?',
    ]) {
      expect(asksAboutFitness([question]), question).toBe(true);
    }
  });

  it('leaves them out of questions about work', () => {
    for (const question of [
      'What did you build?', 'What roles are you open to?', 'How do you test an AI workflow?', 'Tell me about Syncloom',
      'Where did you study?', 'What is your background?', 'Can he start next week?',
    ]) {
      expect(asksAboutFitness([question]), question).toBe(false);
    }
  });

  it('looks at the earlier conversation too, for a follow-up such as "and the week before?"', () => {
    expect(asksAboutFitness(['and the week before?', 'How many workouts did you do last week?'])).toBe(true);
  });
});

describe('one week of approved figures', () => {
  it('keeps the approved fields and turns database numbers into numbers', () => {
    expect(weeklySummary(row)).toEqual({
      weekStart: '2026-11-22', inProgress: false, trainingDays: 4, meditationCount: 3,
      sports: [{ sport: 'boxing', sessions: 2, hours: 2.5 }, { sport: 'running', sessions: 1, hours: 0.8 }],
      averageStrain: 12.4, averageRecovery: 63, averageWakeHour: 6.75, averageWorkoutHour: 18.5,
      averageBedtimeHour: 23.25, wakeSpreadMinutes: 21, workoutSpreadMinutes: 34, bedtimeSpreadMinutes: 28, observedThrough: '2026-11-28',
    });
  });

  it('drops anything that is not on the approved list, whatever the row holds', () => {
    const leaked = weeklySummary({
      ...row, hrv_rmssd_ms: 61, resting_heart_rate_bpm: 52, user_id: 1, access_token: 'secret', raw: { gps: [1, 2] },
      sports: [...row.sports, { sport: 'swimming', sessions: 1, hours: 1 }, { sport: 'boxing', sessions: 1, hours: 1, heart_rate: 150 }],
    });
    const text = JSON.stringify(leaked);
    for (const unlisted of ['hrv', 'heart', 'user_id', 'token', 'secret', 'gps', 'swimming']) expect(text).not.toContain(unlisted);
    expect(leaked!.sports).toHaveLength(3);
  });

  it('keeps a missing value missing: never zero', () => {
    const empty = weeklySummary({ week_start: '2026-11-22', in_progress: true, training_days: null, average_strain: '', sports: null });
    expect(empty).toMatchObject({ trainingDays: null, meditationCount: null, averageStrain: null, averageRecovery: null, sports: [], observedThrough: null });
    expect(empty!.inProgress).toBe(true);
  });

  it('refuses a row without a readable week', () => {
    expect(weeklySummary({ ...row, week_start: null })).toBeNull();
    expect(weeklySummary({ ...row, week_start: '22/11/2026' })).toBeNull();
  });
});

describe('the text handed to the model', () => {
  const now = new Date('2026-11-30T12:00:00Z');
  const week = weeklySummary(row)!;

  it('names the week, each figure and its unit', () => {
    const text = summariesText([week], now);
    expect(text).toContain('Weeks run Sunday to Saturday');
    expect(text).toContain('- Week of 2026-11-22; training days 4; meditation sessions 3; sessions by sport boxing 2 (2.5 h), running 1 (0.8 h); average strain 12.4; average recovery 63%');
    expect(text).not.toMatch(/wake time|workout start|bedtime|\d\d:\d\d|24-hour/);
  });

  it('marks the week in progress and says unknown for what was not recorded', () => {
    const partial = weeklySummary({ week_start: '2026-11-29', in_progress: true, meditation_count: 1 })!;
    const text = summariesText([partial], now);
    expect(text).toContain('Week of 2026-11-29 (still in progress, not a full week)');
    expect(text).toContain('training days unknown');
    expect(text).toContain('sessions by sport none recorded');
    expect(text).toContain('average recovery unknown');
    expect(text.split('\n').at(-1)).not.toMatch(/\b0\b/);
  });

  it('gives no clock times, even for a bedtime after midnight', () => {
    const late = weeklySummary({ ...row, average_bedtime_hour: '0.50' })!;
    expect(summariesText([late], now)).not.toMatch(/bedtime|\d\d:\d\d/);
  });

  it('says how fresh the figures are', () => {
    expect(summariesText([week], now)).toContain('The latest recorded day is 2026-11-28.');
    expect(summariesText([week], new Date('2026-12-05T12:00:00Z'))).toContain('more than 2 days ago: say the figures may be out of date');
    expect(summariesText([{ ...week, observedThrough: null }], now)).toContain('No recorded day is known');
  });

  it('is empty when there is nothing to tell', () => {
    expect(summariesText([], now)).toBe('');
  });
});

describe('reading the figures', () => {
  const question = ['How many workouts did you do last week?'];

  it('reads nothing unless the owner has allowed public dashboard data', async () => {
    for (const flag of [undefined, 'false', 'TRUE', '1']) {
      vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA', flag);
      const { fake, queries } = database();
      expect(await weeklySummaries(fake, question)).toBe('');
      expect(queries).toEqual([]);
    }
  });

  it('reads nothing for a question that is not about fitness or habits', async () => {
    vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA', 'true');
    const { fake, queries } = database();
    expect(await weeklySummaries(fake, ['What did you build?'])).toBe('');
    expect(queries).toEqual([]);
  });

  it('asks the one view for the approved columns by name, and releases the connection', async () => {
    vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA', 'true');
    const { fake, queries, release } = database();
    const text = await weeklySummaries(fake, question, new Date('2026-11-30T12:00:00Z'));
    expect(text).toContain('- Week of 2026-11-22; training days 4');
    expect(queries).toHaveLength(1);
    const query = queries[0]!;
    expect(query).toMatch(/FROM chat_public_weekly\b/);
    expect(query).not.toContain('*');
    expect(query).not.toMatch(/whoop_|strava_|hrv|heart|sleep_|user_id|token/i);
    expect(query.match(/\bFROM\b/g)).toHaveLength(1);
    expect(release).toHaveBeenCalledOnce();
  });

  it('releases the connection when the read fails', async () => {
    vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA', 'true');
    const release = vi.fn();
    const failing: ChatDatabase = { connect: async () => ({ query: async () => { throw new Error('permission denied'); }, release }) };
    await expect(weeklySummaries(failing, question)).rejects.toThrow('permission denied');
    expect(release).toHaveBeenCalledOnce();
  });
});
