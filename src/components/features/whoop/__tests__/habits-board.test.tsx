import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccountabilityDashboard } from '../AccountabilityDashboard';
import { HabitsLedger } from '../HabitsLedger';
import { HabitsPastWeek } from '../HabitsPastWeek';
import { WeeklyHabitsChart } from '../WeeklyHabitsChart';
import { habitWeek, habitWeeks } from '../habit-fixtures';

// Synthetic weeks only. Spreads are stored in hours: 0.3 h is 18 min, 0.4 h is 24 min, 0.7 h is 42 min.
const lastWeek = habitWeek('2026-11-22', { trainingDays: 3, meditationCount: 5, stdWakeHour: 0.3, stdWorkoutHour: 0.4, stdSleepStartHour: 0.7 });
const ongoingWeek = habitWeek('2026-11-29', { trainingDays: 1, meditationCount: 1, stdWakeHour: 1.1, stdWorkoutHour: 1.2, stdSleepStartHour: 1.3 });
const olderWeek = habitWeek('2026-11-15', { trainingDays: 2, meditationCount: 2, stdWakeHour: 0.8, stdWorkoutHour: 0.9, stdSleepStartHour: 1 });

// 24 baseline weeks from May 3 to Oct 11, four recent weeks from Oct 18 to Nov 8, then the running week of Nov 15.
const history = [
    ...habitWeeks('2026-05-03', 24, () => ({ trainingDays: 2, meditationCount: 0, stdSleepStartHour: 0.5, stdWakeHour: 1, stdWorkoutHour: 2 })),
    habitWeek('2026-10-18', { trainingDays: 1, stdSleepStartHour: 0.5, stdWakeHour: 1 }),
    habitWeek('2026-10-25', { trainingDays: 1, stdSleepStartHour: 0.5, stdWakeHour: 1, stdWorkoutHour: 1 }),
    habitWeek('2026-11-01', { trainingDays: 2, stdSleepStartHour: 1, stdWakeHour: 1 }),
    habitWeek('2026-11-08', { trainingDays: 2, meditationCount: 2, stdSleepStartHour: 0.75, stdWakeHour: 1, stdWorkoutHour: 1.5 }),
    habitWeek('2026-11-15', { trainingDays: 7, meditationCount: 9, stdSleepStartHour: 3, stdWakeHour: 3, stdWorkoutHour: 3 }),
];

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const count = (html: string, part: string) => html.split(part).length - 1;

describe('past week summary', () => {
    it('shows the last completed week, not the ongoing week', () => {
        const html = renderToStaticMarkup(<HabitsPastWeek weeks={[olderWeek, lastWeek, ongoingWeek]} lastCompleted="2026-11-22" />);
        for (const part of ['Nov 22-28', '3 days', '5 sessions', '±18 min', '±24 min', '±42 min']) {
            expect(html).toContain(part);
        }
        expect(html).not.toContain('Nov 29-Dec 5');
    });

    it('does not pass an older or ongoing week off as last week', () => {
        const html = renderToStaticMarkup(<HabitsPastWeek weeks={[olderWeek, ongoingWeek]} lastCompleted="2026-11-22" />);
        expect(html).toContain('No data for last week');
        expect(html).not.toContain('Nov 15-21');
        expect(html).not.toContain('Nov 29-Dec 5');
        expect(html).not.toContain('vs 6m');
    });

    it('lists the habits as sleep, meditation, workout, training, wake', () => {
        const html = renderToStaticMarkup(<HabitsPastWeek weeks={[lastWeek]} lastCompleted="2026-11-22" />);
        expect([...html.matchAll(/class="hb-kpi-cell" data-habit="(\w+)"/g)].map(match => match[1]))
            .toEqual(['sleep', 'meditation', 'workout', 'training', 'wake']);
    });

    it('sets each value beside its change from the 24 weeks before the last four', () => {
        const html = renderToStaticMarkup(<HabitsPastWeek weeks={history} lastCompleted="2026-11-08" />);
        // Sleep: 45 min this week against a 30 min baseline. Training: 2 days against 2.0. Wake: 60 min against 60.
        expect(html).toContain('title="This week ±45 min vs prior 6-month baseline ±30 min (May-Oct weekly average): +15 min (+50%)"');
        expect(html).toContain('Up 15 minutes, 50% wider, versus the prior 6-month baseline of plus or minus 30 minutes (May to October weekly average).');
        // Workout: 90 min against 120 min.
        expect(html).toContain('title="This week ±90 min vs prior 6-month baseline ±120 min (May-Oct weekly average): -30 min (-25%)"');
        expect(html).toContain('Down 30 minutes, 25% tighter, versus the prior 6-month baseline of plus or minus 120 minutes (May to October weekly average).');
        expect(text(html)).toContain('This week vs the prior 6-month baseline (6m): the May-Oct weekly average.');
    });

    it('shows a change of nothing without an arrow', () => {
        const html = renderToStaticMarkup(<HabitsPastWeek weeks={history} lastCompleted="2026-11-08" />);
        expect(html).toContain('title="This week 2 days vs prior 6-month baseline 2.0 days per week (May-Oct weekly average): 0.0 d (0%)"');
        expect(html).toContain('No change versus the prior 6-month baseline of 2.0 days per week (May to October weekly average).');
        // Sleep and meditation rise, workout falls; training and wake are level.
        expect(count(html, 'hb-arrow-up"')).toBe(3);
        expect(count(html, 'hb-arrow-down"')).toBe(2);
    });

    it('gives no percent against a baseline of zero', () => {
        const html = renderToStaticMarkup(<HabitsPastWeek weeks={history} lastCompleted="2026-11-08" />);
        expect(html).toContain('title="This week 2 sessions vs prior 6-month baseline 0.0 sessions per week (May-Oct weekly average): +2.0"');
        expect(html).toContain('Up 2.0 sessions, versus the prior 6-month baseline of 0.0 sessions per week (May to October weekly average).');
    });

    it('leaves the indicator out for a habit with no value last week', () => {
        const weeks = [...history.slice(0, 27), habitWeek('2026-11-08', { trainingDays: 2, stdSleepStartHour: 0.75 })];
        const html = renderToStaticMarkup(<HabitsPastWeek weeks={weeks} lastCompleted="2026-11-08" />);
        expect(count(html, 'class="hb-kpi-delta"')).toBe(3);
        expect(html).toContain('≤1 workout');
        expect(html).toContain('≤1 data point');
        expect(count(html, 'N/A')).toBe(2);
    });

    it('leaves every indicator and the key out when no earlier weeks make a baseline', () => {
        const html = renderToStaticMarkup(<HabitsPastWeek weeks={history.slice(24, 28)} lastCompleted="2026-11-08" />);
        expect(html).toContain('Nov 8-14');
        expect(html).not.toContain('hb-kpi-delta');
        expect(html).not.toContain('prior 6-month baseline');
    });
});

describe('weekly charts', () => {
    const html = renderToStaticMarkup(<WeeklyHabitsChart weeks={history} year={2026} lastCompleted="2026-11-08" yearToDate />);
    const card = (habit: string) => html.slice(html.indexOf(`data-habit="${habit}"`), html.indexOf('hb-chart-legend', html.indexOf(`data-habit="${habit}"`)));

    it('draws one card per habit as sleep, meditation, workout, training, wake', () => {
        expect([...html.matchAll(/<article class="hb-card" data-habit="(\w+)"/g)].map(match => match[1]))
            .toEqual(['sleep', 'meditation', 'workout', 'training', 'wake']);
    });

    it('compares the last four ended weeks with the 24 before them and leaves the running week out', () => {
        // Training: (1 + 1 + 2 + 2) / 4 = 1.5 against 2.0; the running week's 7 days take no part.
        const training = text(card('training'));
        expect(training).toContain('Last 4 Weeks 1.5 days -0.5 d (-25%) vs 6m');
        expect(training).toContain('Prior 6-Mo Baseline 2.0 days May-Oct · 24 wks');
    });

    it('keeps the running week in the year so far', () => {
        // 29 weeks: 24 x 2 + 1 + 1 + 2 + 2 + 7 = 61 days, 61 / 29 = 2.1.
        const training = text(card('training'));
        expect(training).toContain('2026 · 29 weeks · days / week');
        expect(training).toContain('Weekly Average 2.1 days 2026 YTD');
        expect(training).toContain('Weeks Tracked 29 May-Nov');
    });

    it('calls a tighter spread tighter and a wider one wider', () => {
        // Sleep: (30 + 30 + 60 + 45) / 4 = 41.25 against 30. Workout: (60 + 90) / 2 = 75 against 120.
        expect(text(card('sleep'))).toContain('Last 4 Weeks ±41 min +11 min (+38%) wider');
        expect(card('sleep')).toContain('hb-stat-delta hb-delta-neg');
        expect(text(card('workout'))).toContain('Last 4 Weeks ±75 min -45 min (-38%) tighter · 2 of 4 wks');
        expect(card('workout')).toContain('hb-stat-delta hb-delta-pos');
    });

    it('counts only the weeks that have a spread', () => {
        // Workout has a spread in 24 baseline weeks, two recent weeks and the running week.
        const workout = text(card('workout'));
        expect(workout).toContain('2026 · 27 weeks · spread in minutes (SD)');
        expect(workout).toContain('Weeks Tracked 27 of 29 wks');
    });

    it('shows a level change without a direction', () => {
        expect(text(card('wake'))).toContain('Last 4 Weeks ±60 min 0 min (0%) vs 6m');
        expect(card('wake')).not.toContain('hb-delta-pos');
        expect(card('wake')).not.toContain('hb-delta-neg');
    });

    it('reads each chart out in a sentence', () => {
        // Workout over the year: (24 x 120 + 60 + 90 + 180) / 27 = 118.9 min.
        expect(html).toContain('aria-label="Bar chart of weekly workout start-time spread (sample SD in minutes) across 27 tracked weeks of 2026, averaging plus or minus 119 minutes, 75 minutes over the last 4 weeks (2 weeks with 2+ workouts) versus a prior 6-month May to October baseline of 120 minutes (-45 minutes tighter)."');
        expect(html).toContain('aria-label="Line chart of weekly logged training days across 29 weeks of 2026 (May 3 to Nov 15), averaging 2.1 days per week, 1.5 days over the last 4 weeks versus a prior 6-month May to October baseline of 2.0 days (-0.5 days)."');
    });

    it('names every second week under each chart and ends on the newest', () => {
        const weeksNamed = [...card('training').matchAll(/hb-tick-week[^>]*>([^<]+)</g)].map(match => match[1]);
        expect(weeksNamed.slice(0, 3)).toEqual(['May 3', 'May 17', 'May 31']);
        expect(weeksNamed[weeksNamed.length - 1]).toBe('Nov 15');
        expect(weeksNamed).toHaveLength(15);
    });

    it('rules off the top of a plot that a week lifted above the usual ceiling, and only then', () => {
        const gridLines = (habit: string) => {
            const grid = card(habit).slice(card(habit).indexOf('class="hb-grid"'));
            return count(grid.slice(0, grid.indexOf('</g>')), '<line');
        };
        // Workout: steps 0 to 180, and the running week's 180 min sits on the ceiling. Sleep: the running week's 180 min is above 120.
        expect(gridLines('workout')).toBe(4);
        expect(gridLines('sleep')).toBe(6);
    });

    it('keeps the count of contributing weeks on one line', () => {
        expect(card('workout')).toContain('<span class="hb-delta-note hb-nowrap">· 2 of 4 wks</span>');
    });

    it('draws a bar only for a week that has a spread, and a dot for every week of a count', () => {
        expect(count(card('workout'), 'class="hb-bar"')).toBe(27);
        expect(count(card('training'), 'class="hb-dot"')).toBe(29);
    });

    it('has nothing to compare in a year whose only week is still running', () => {
        const only = renderToStaticMarkup(<WeeklyHabitsChart weeks={[habitWeek('2026-11-15', { trainingDays: 3 })]} year={2026} lastCompleted="2026-11-08" yearToDate />);
        expect(text(only)).toContain('Last 4 Weeks N/A Prior 6-Mo Baseline N/A No earlier weeks');
        expect(only).not.toContain('hb-stat-delta');
    });

    it('labels a finished year as the full year', () => {
        const finished = renderToStaticMarkup(<WeeklyHabitsChart weeks={history} year={2026} lastCompleted="2027-01-03" yearToDate={false} />);
        expect(text(finished)).toContain('2026 full year');
        expect(finished).not.toContain('YTD');
    });
});

describe('progress ledger', () => {
    afterEach(() => vi.unstubAllEnvs());

    it('keeps a week that starts on the first of a month in that month, west of UTC too', () => {
        vi.stubEnv('TZ', 'America/New_York');
        const html = text(renderToStaticMarkup(
            <HabitsLedger weeks={[habitWeek('2026-02-01'), habitWeek('2026-03-01')]} year={2026} yearToDate />,
        ));
        expect(html).toContain('Feb (1w)');
        expect(html).toContain('Mar (1w)');
        expect(html).not.toContain('Jan');
    });

    it('heads its columns as sleep, meditation, workout, training, wake', () => {
        const html = text(renderToStaticMarkup(<HabitsLedger weeks={[lastWeek]} year={2026} yearToDate />));
        expect(html).toContain('Period Sleep SD (weekly avg) Meditation (weekly avg) Workout SD (weekly avg) Training Days (weekly avg) Wake SD (weekly avg)');
        expect(html).toContain('Month Sleep SD (avg) Meditation (avg) Workout SD (avg) Training (avg) Wake SD (avg)');
    });

    it('rounds each period to a weekly average and skips weeks without a spread', () => {
        // February: training 2 and 3 average 2.5, meditation 1 and 2 average 1.5, one wake spread of 30 min, no workout spread.
        const weeks = [
            habitWeek('2026-02-01', { trainingDays: 2, meditationCount: 1, stdWakeHour: 0.5 }),
            habitWeek('2026-02-08', { trainingDays: 3, meditationCount: 2, stdSleepStartHour: 1 }),
            habitWeek('2026-03-01', { trainingDays: 1 }),
        ];
        const html = text(renderToStaticMarkup(<HabitsLedger weeks={weeks} year={2026} yearToDate />));
        expect(html).toContain('Feb (2w) ±60 min 2 N/A 3 days ±30 min');
        expect(html).toContain('Mar (1w) N/A 0 N/A 1 day N/A');
        expect(html).toContain('Year to Date (3 weeks) ±60 min 1 N/A 2 days ±30 min');
    });

    it('adds up the logged days and sessions and never a spread', () => {
        const weeks = [
            habitWeek('2026-02-01', { trainingDays: 2, meditationCount: 1, stdWakeHour: 0.5 }),
            habitWeek('2026-02-08', { trainingDays: 3, meditationCount: 2 }),
        ];
        const html = renderToStaticMarkup(<HabitsLedger weeks={weeks} year={2026} yearToDate />);
        expect(text(html)).toContain('Year Total - 3 sessions - 5 days -');
        expect(count(html, 'aria-label="Not applicable - timing spread does not sum"')).toBe(3);
        expect(text(html)).toContain('Year Total adds up the logged training days (5 days) and meditation sessions (3 sessions).');
    });

    it('names a finished year as its full-year average', () => {
        const html = text(renderToStaticMarkup(<HabitsLedger weeks={[olderWeek, lastWeek]} year={2026} yearToDate={false} />));
        expect(html).toContain('2026 Year Summary');
        expect(html).toContain('Year Average (2 weeks)');
        // Meditation: (2 + 5) / 2 = 3.5, shown as 4.
        expect(html).toContain('Year Average (2 weeks) ±51 min 4 ±39 min 3 days ±33 min');
        expect(html).not.toContain('Year to Date');
    });
});

describe('accountability dashboard', () => {
    it('says so when no week is stored, and shows no controls', () => {
        const html = renderToStaticMarkup(<AccountabilityDashboard weeks={[]} today="2026-12-02" />);
        expect(html).toContain('No workout data yet');
        expect(html).not.toContain('hb-year-btn');
        expect(html).not.toContain('Past Week Summary');
    });

    it('offers the years that have weeks and opens on the current one', () => {
        const weeks = [habitWeek('2025-12-21', { trainingDays: 1 }), olderWeek, lastWeek, ongoingWeek];
        const html = renderToStaticMarkup(<AccountabilityDashboard weeks={weeks} today="2026-12-02" />);
        expect([...html.matchAll(/class="hb-year-btn" aria-pressed="(\w+)">(\d+)</g)].map(match => [match[2], match[1]]))
            .toEqual([['2025', 'false'], ['2026', 'true']]);
        expect(text(html)).toContain('Controls weekly charts &amp; yearly ledger · 2026 (3 weeks)');
        expect(html).toContain('Weekly Progress Tracker - 2026');
    });

    it('orders the board as past week, charts, ledger', () => {
        const html = renderToStaticMarkup(<AccountabilityDashboard weeks={[olderWeek, lastWeek, ongoingWeek]} today="2026-12-02" />);
        const at = ['Past Week Summary', 'Timing through the week', 'Weekly Progress Tracker - 2026'].map(part => html.indexOf(part));
        expect(at.every(position => position > 0)).toBe(true);
        expect([...at].sort((a, b) => a - b)).toEqual(at);
    });

    it('shows the previous December week at the beginning of January', () => {
        const html = renderToStaticMarkup(
            <AccountabilityDashboard weeks={[habitWeek('2026-12-27', { meditationCount: 5 })]} today="2027-01-03" />,
        );
        expect(html).toContain('Dec 27-Jan 2');
        expect(html).toContain('5 sessions');
    });

    it('opens on the newest stored year when the current year has no week yet, and keeps the past week summary', () => {
        const html = renderToStaticMarkup(<AccountabilityDashboard weeks={[olderWeek, lastWeek]} today="2027-01-01" />);
        expect(html).toContain('aria-pressed="true">2026<');
        expect(html).toContain('2026 Year Summary');
        expect(html).toContain('Past Week Summary');
    });
});
