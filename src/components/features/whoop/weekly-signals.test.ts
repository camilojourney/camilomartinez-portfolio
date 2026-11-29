import { describe, expect, it } from 'vitest';
import { weeklySignals } from './weekly-signals';

const dates = Array.from({length: 56}, (_,i) => new Date(Date.UTC(2025,0,6+i)).toISOString().slice(0,10));
const daily = {
    strain: new Map(dates.map(d => [d, 10])),
    recovery: new Map(dates.map(d => [d, 67])),
};
const mornings = dates.map((date,i) => ({ date, hrvMs: 100-i, restingBpm: 60 }));

describe('calendar evidence for weekly signals', () => {
    it('compares midweek totals with the same weekdays, not full weeks', () => {
        const weekdays = dates.slice(0,-4);
        const data = weeklySignals({ strain: daily.strain, recovery: new Map(weekdays.map(d => [d,67])) }, []);
        expect(data?.strain).toEqual({current:30,usual:30,days:3,weeks:4});
        expect(data?.trained.current).toBeNull();
        expect(data?.slept.current).toBeNull();
        expect(data?.stress.windows.at(-1)?.end).toBe('2025-02-23');
    });

    it('requires three strict declines, green weeks, and complete HRV windows', () => {
        expect(weeklySignals(daily, [], mornings)?.stress.flag).toBe(true);
        const nongreen = { ...daily, recovery: new Map(daily.recovery).set('2025-03-02', 60) };
        expect(weeklySignals(nongreen, [], mornings)?.stress.flag).toBe(false);
        expect(weeklySignals(daily, [], mornings.map(r => ({ ...r, hrvMs: 75 })))?.stress.flag).toBe(false);
        const missing = mornings.filter(r => r.date !== '2025-03-01');
        expect(weeklySignals(daily, [], missing)?.stress.flag).toBeNull();
        expect(weeklySignals(daily, [], missing)?.morning[0]?.recent).toBeNull();
    });

    it('does not infer a spike at 110 percent, or a dip from one low week', () => {
        const strain = new Map(daily.strain), recovery = new Map(daily.recovery);
        for (const d of dates.slice(-7)) { strain.set(d,11); recovery.set(d,50); }
        const result = weeklySignals({strain,recovery},[]);
        expect(result?.lowRecovery).toBe(false);
        expect(result?.highLoad).toBe(false);
        expect(weeklySignals({strain:new Map(),recovery:new Map()},[])).toBeNull();
    });
});
