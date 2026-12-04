import { describe, expect, it } from 'vitest';

import { QUOTA_HEADER, blockedUntil, countdown, limitFrom, parseLimit, parseQuota, parseStatus, quotaFromHeader } from '../quota';

const quota = { remainingDay: 7, remainingWeek: 25, dayReset: '2026-12-01T00:00:00.000Z', weekReset: '2026-12-07T00:00:00.000Z' };

describe('reading what the server says a visitor has left', () => {
  it('accepts a well-formed quota and drops fields it does not know', () => {
    expect(parseQuota({ ...quota, extra: 'ignored' })).toEqual(quota);
  });

  it('refuses counts outside the limits and times that are not times', () => {
    for (const broken of [
      null, 'text', {},
      { ...quota, remainingDay: -1 }, { ...quota, remainingDay: 11 }, { ...quota, remainingDay: 1.5 }, { ...quota, remainingDay: '7' },
      { ...quota, remainingWeek: 31 }, { ...quota, dayReset: 'tomorrow' }, { ...quota, weekReset: 5 },
    ]) {
      expect(parseQuota(broken)).toBeNull();
    }
  });

  it('reads the quota from the response header and survives a broken one', () => {
    const response = (value?: string) => new Response(null, { headers: value === undefined ? {} : { [QUOTA_HEADER]: value } });
    expect(quotaFromHeader(response(JSON.stringify(quota)))).toEqual(quota);
    expect(quotaFromHeader(response('{not json'))).toBeNull();
    expect(quotaFromHeader(response())).toBeNull();
  });

  it('reads a status with or without a limit', () => {
    const limit = { error: 'daily_limit', message: 'You have asked today\'s 10 questions.', resetAt: quota.dayReset };
    expect(parseStatus({ quota, limit: null })).toEqual({ quota, limit: null });
    expect(parseStatus({ quota, limit })).toEqual({ quota, limit });
    expect(parseStatus({ quota: { ...quota, remainingDay: 99 }, limit })).toBeNull();
    expect(parseLimit({ ...limit, message: ' ' })).toBeNull();
    expect(parseLimit({ ...limit, resetAt: 'soon' })).toBeNull();
  });
});

describe('a refused question', () => {
  const now = Date.parse('2026-11-30T12:00:00.000Z');

  it('is read from the chat route\'s own reply', async () => {
    const notice = { error: 'daily_limit', message: 'You have asked today\'s 10 questions.', resetAt: quota.dayReset };
    expect(await limitFrom(Response.json(notice, { status: 429 }), now)).toEqual(notice);
  });

  it('still gets a wait when the refusal came from somewhere else', async () => {
    const foreign = Response.json({ message: 'Slow down.' }, { status: 429, headers: { 'retry-after': '5' } });
    expect(await limitFrom(foreign, now)).toEqual({ error: 'minute_limit', message: 'Slow down.', resetAt: '2026-11-30T12:00:05.000Z' });
    // With nothing usable in it, the wait is a minute and the words are the widget's own.
    for (const bare of [new Response('<html>429</html>', { status: 429 }), new Response(null, { status: 429, headers: { 'retry-after': 'Wed, 21 Oct 2026 07:28:00 GMT' } })]) {
      expect(await limitFrom(bare, now)).toEqual({ error: 'minute_limit', message: expect.stringContaining('Too many questions'), resetAt: '2026-11-30T12:01:00.000Z' });
    }
  });
});

describe('when a visitor may ask again', () => {
  const now = Date.parse('2026-11-30T12:00:00.000Z');
  const refusal = (resetAt: string) => ({ error: 'minute_limit' as const, message: 'Wait a moment.', resetAt });

  it('lets them ask while they have questions left and nothing refused them', () => {
    expect(blockedUntil(quota, null, now)).toBeNull();
    expect(blockedUntil(null, null, now)).toBeNull();
  });

  it('stops them when the day or the week is used up, before they try', () => {
    expect(blockedUntil({ ...quota, remainingDay: 0 }, null, now)).toBe(quota.dayReset);
    expect(blockedUntil({ ...quota, remainingDay: 0, remainingWeek: 0 }, null, now)).toBe(quota.weekReset);
  });

  it('waits for the later of a refusal and a used-up allowance', () => {
    const soon = '2026-11-30T12:00:40.000Z';
    expect(blockedUntil(quota, refusal(soon), now)).toBe(soon);
    expect(blockedUntil({ ...quota, remainingDay: 0 }, refusal(soon), now)).toBe(quota.dayReset);
  });

  it('ends the wait by the visitor\'s own clock', () => {
    expect(blockedUntil(quota, refusal('2026-11-30T12:00:00.000Z'), now)).toBeNull();
    expect(blockedUntil({ ...quota, remainingDay: 0 }, null, Date.parse(quota.dayReset))).toBeNull();
  });
});

describe('the countdown to a reset', () => {
  const now = Date.parse('2026-11-30T12:00:00.000Z');
  const after = (seconds: number) => new Date(now + seconds * 1_000).toISOString();

  it('shows the two largest units', () => {
    expect(countdown(after(3 * 86_400 + 5 * 3_600 + 59), now)).toBe('3d 5h');
    expect(countdown(after(5 * 3_600 + 12 * 60 + 30), now)).toBe('5h 12m');
    expect(countdown(after(12 * 60 + 30), now)).toBe('12m 30s');
    expect(countdown(after(30), now)).toBe('30s');
  });

  it('rounds a part second up, so it never reads 0s while time remains', () => {
    expect(countdown(new Date(now + 1).toISOString(), now)).toBe('1s');
  });

  it('stops at zero once the time has passed', () => {
    expect(countdown(after(-60), now)).toBe('0s');
  });
});
