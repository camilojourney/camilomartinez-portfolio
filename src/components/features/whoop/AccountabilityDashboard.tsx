'use client';

import { useState } from 'react';
import { HabitsLedger } from './HabitsLedger';
import { HabitsPastWeek } from './HabitsPastWeek';
import { InfoPopover } from './InfoPopover';
import { WeeklyHabitsChart } from './WeeklyHabitsChart';
import { lastCompletedWeekStart, yearOf, type WeeklyHabits } from './habit-stats';

interface AccountabilityDashboardProps {
    /** Every stored week, oldest first. */
    weeks: WeeklyHabits[];
    /** The day the page was rendered, YYYY-MM-DD. Passed in so server and browser agree on "last week". */
    today: string;
}

export function AccountabilityDashboard({ weeks, today }: AccountabilityDashboardProps) {
    const years = [...new Set(weeks.map(week => yearOf(week.weekStart)))];
    const thisYear = yearOf(today);
    const [picked, setPicked] = useState<number | null>(null);
    const year = picked ?? (years.includes(thisYear) ? thisYear : years[years.length - 1]);
    const lastCompleted = lastCompletedWeekStart(new Date(`${today}T00:00:00Z`));
    const yearWeeks = weeks.filter(week => yearOf(week.weekStart) === year);

    if (year === undefined) {
        return (
            <div className="panel panel-pad mt-10 max-w-2xl" role="status">
                <h2 className="title-sm">No workout data yet</h2>
                <p className="body-muted mt-2">
                    The board fills in once the WHOOP sync has stored at least one week of workouts. Check back after the next refresh.
                </p>
            </div>
        );
    }

    return (
        <>
            <div className="hb-controls-bar">
                <div className="hb-year-wrap">
                    <div className="hb-year-group" role="group" aria-label="Select year for weekly charts and yearly ledger">
                        {years.map(option => (
                            <button key={option} type="button" className="hb-year-btn"
                                aria-pressed={option === year} onClick={() => setPicked(option)}>
                                {option}
                            </button>
                        ))}
                    </div>
                    <p className="hb-year-scope">
                        Controls weekly charts &amp; yearly ledger · {year} ({yearWeeks.length} {yearWeeks.length === 1 ? 'week' : 'weeks'})
                    </p>
                </div>
                <InfoPopover label="About chart labels" className="hb-labels-key">
                    <p>
                        <strong>Descriptive summary:</strong> summarizes what was recorded (counts, averages, or timing spread) with no statistical test or causal claim. Every figure on this page is a descriptive summary of one person's observational records.
                    </p>
                    <p>
                        <strong>Exploratory analysis</strong> and <strong>Pre-specified observational hypothesis test</strong> appear on the companion Fitness dashboard where relationships between strain and recovery/HRV are examined; neither is a randomized experiment.
                    </p>
                </InfoPopover>
            </div>

            <HabitsPastWeek weeks={weeks} lastCompleted={lastCompleted} />
            <WeeklyHabitsChart weeks={weeks} year={year} lastCompleted={lastCompleted} yearToDate={year >= thisYear} />
            <HabitsLedger weeks={yearWeeks} year={year} yearToDate={year >= thisYear} />
        </>
    );
}
