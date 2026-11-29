import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WeeklyAccountabilityMetrics } from '../WeeklyAccountabilityMetrics';

const lastWeek = {
    weekStart: '2026-11-22', weekEnd: '2026-11-28',
    trainingDays: 3, meditationSessions: 5,
    avgWakeTime: '07:00', wakeTimeStdDev: 17,
    avgWorkoutStartTime: '08:00', workoutStartStdDev: 23,
    avgSleepStartTime: '23:00', sleepStartStdDev: 41,
};
const ongoingWeek = {
    ...lastWeek, weekStart: '2026-11-29', weekEnd: '2026-12-05',
    trainingDays: 1, meditationSessions: 1,
    wakeTimeStdDev: 70, workoutStartStdDev: 72, sleepStartStdDev: 74,
};
const olderWeek = {
    ...lastWeek, weekStart: '2026-11-15', weekEnd: '2026-11-21',
    trainingDays: 2, meditationSessions: 2,
    wakeTimeStdDev: 50, workoutStartStdDev: 52, sleepStartStdDev: 54,
};

describe('weekly accountability summary', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-12-02T12:00:00Z'));
    });
    afterEach(() => vi.useRealTimers());

    it('shows the last completed week, not the year average or the ongoing week', () => {
        const html = renderToStaticMarkup(
            <WeeklyAccountabilityMetrics data={[ongoingWeek, olderWeek, lastWeek]} showTable={false} />,
        );

        for (const text of ['Nov 22-28', '3 days', '5 sessions', '±17 min', '±23 min', '±41 min']) {
            expect(html).toContain(text);
        }
        expect(html).not.toContain('Nov 29-Dec 5');
    });

    it('does not pass an older or ongoing week off as last week', () => {
        const html = renderToStaticMarkup(
            <WeeklyAccountabilityMetrics data={[olderWeek, ongoingWeek]} showTable={false} />,
        );

        expect(html).toContain('No data for last week');
        expect(html).not.toContain('Nov 15-21');
        expect(html).not.toContain('Nov 29-Dec 5');
    });

    it('shows the previous December week at the beginning of January', () => {
        vi.setSystemTime(new Date('2027-01-03T00:00:00Z'));
        const data = [{ ...lastWeek, weekStart: '2026-12-27', weekEnd: '2027-01-02' }];
        const html = renderToStaticMarkup(<WeeklyAccountabilityMetrics data={data} selectedYear={2027} showTable={false} />);

        expect(html).toContain('Dec 27-Jan 2');
        expect(html).toContain('5 sessions');
    });

    it('keeps the selected completed year as a yearly average', () => {
        vi.setSystemTime(new Date('2027-02-01T00:00:00Z'));
        const html = renderToStaticMarkup(
            <WeeklyAccountabilityMetrics data={[olderWeek, lastWeek]} selectedYear={2026} showTable={false} />,
        );

        expect(html).toContain('2026 Summary');
        expect(html).toContain('2026 Average (2 weeks)');
        expect(html).toContain('4 sessions');
    });
});
