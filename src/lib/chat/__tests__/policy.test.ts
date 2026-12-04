import { describe, expect, it } from 'vitest';

import { WEEKLY_BUDGET_MICRO_USD, costMicroUsd, windows, worstCaseMicroUsd } from '../policy';

describe('what a call costs', () => {
  it('prices tokens at the published rate, in micro-dollars', () => {
    // 1M input tokens at $0.075 and 1M output at $0.30 cannot fit one call, so use a thousandth.
    expect(costMicroUsd('openai/gpt-oss-20b', 1_000, 1_000)).toBe(75 + 300);
    expect(costMicroUsd('openai/gpt-oss-120b', 1_000, 1_000)).toBe(150 + 600);
  });

  it('rounds a fraction of a micro-dollar up, never down', () => {
    // One input token of gpt-oss-20b is 0.075 micro-dollars.
    expect(costMicroUsd('openai/gpt-oss-20b', 1, 0)).toBe(1);
    expect(costMicroUsd('openai/gpt-oss-20b', 0, 0)).toBe(0);
  });

  it('refuses a model with no published price, including names inherited from Object', () => {
    for (const model of ['gpt-4o-mini', '', 'toString', '__proto__']) {
      expect(() => costMicroUsd(model, 1, 1)).toThrow('unpriced_model');
      expect(() => worstCaseMicroUsd(model)).toThrow('unpriced_model');
    }
  });

  it('refuses token counts the model cannot have produced', () => {
    for (const [prompt, completion] of [[-1, 0], [0, -1], [1.5, 0], [Number.NaN, 0], [131_073, 0], [0, 65_537], [Number.MAX_SAFE_INTEGER + 1, 0]] as const) {
      expect(() => costMicroUsd('openai/gpt-oss-20b', prompt, completion)).toThrow('implausible_usage');
    }
  });

  it('sets aside the most a call can cost: a full context window in and the longest answer out', () => {
    expect(worstCaseMicroUsd('openai/gpt-oss-20b')).toBe(costMicroUsd('openai/gpt-oss-20b', 131_072, 65_536));
    expect(worstCaseMicroUsd('openai/gpt-oss-120b')).toBe(costMicroUsd('openai/gpt-oss-120b', 131_072, 65_536));
    // Either model leaves room for many calls in one week's budget.
    expect(WEEKLY_BUDGET_MICRO_USD / worstCaseMicroUsd('openai/gpt-oss-120b')).toBeGreaterThan(30);
  });

  it('caps a week at two dollars', () => {
    expect(WEEKLY_BUDGET_MICRO_USD).toBe(2_000_000);
  });
});

describe('the minute, day and week a moment falls in', () => {
  const iso = (date: Date) => date.toISOString();

  it('starts the week on Monday at 00:00 UTC', () => {
    // 2026-11-30 is a Monday.
    const monday = windows(new Date('2026-11-30T00:00:00.000Z'));
    expect(iso(monday.week)).toBe('2026-11-30T00:00:00.000Z');
    expect(iso(monday.weekEnd)).toBe('2026-12-07T00:00:00.000Z');
  });

  it('keeps Sunday night in the week that began six days earlier', () => {
    const sunday = windows(new Date('2026-12-06T23:59:59.999Z'));
    expect(iso(sunday.week)).toBe('2026-11-30T00:00:00.000Z');
    expect(iso(sunday.weekEnd)).toBe('2026-12-07T00:00:00.000Z');
  });

  it('starts a new week one millisecond later, across a month and a year', () => {
    expect(iso(windows(new Date('2026-12-07T00:00:00.000Z')).week)).toBe('2026-12-07T00:00:00.000Z');
    // 2027-01-01 is a Friday: its week began on Monday 2026-12-28.
    expect(iso(windows(new Date('2027-01-01T12:00:00.000Z')).week)).toBe('2026-12-28T00:00:00.000Z');
  });

  it('ignores daylight saving: the day and week are UTC', () => {
    // US clocks changed on 2026-11-01 and change again on 2027-03-14. Both days are 24 UTC hours.
    for (const day of ['2026-11-01', '2027-03-14']) {
      const found = windows(new Date(`${day}T05:30:00.000Z`));
      expect(iso(found.day)).toBe(`${day}T00:00:00.000Z`);
      expect(found.dayEnd.getTime() - found.day.getTime()).toBe(86_400_000);
    }
  });

  it('bounds the minute and the day', () => {
    const found = windows(new Date('2026-11-30T12:34:56.789Z'));
    expect(iso(found.minute)).toBe('2026-11-30T12:34:00.000Z');
    expect(iso(found.minuteEnd)).toBe('2026-11-30T12:35:00.000Z');
    expect(iso(found.day)).toBe('2026-11-30T00:00:00.000Z');
    expect(iso(found.dayEnd)).toBe('2026-12-01T00:00:00.000Z');
  });
});
