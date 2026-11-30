import {
    HABITS, average, byMonth, formatLevel, monthName, total, type Habit, type HabitKey, type WeeklyHabits,
} from './habit-stats';

const COLUMNS: Record<HabitKey, { year: string; month: string }> = {
    sleep: { year: 'Sleep SD', month: 'Sleep SD' },
    meditation: { year: 'Meditation', month: 'Meditation' },
    workout: { year: 'Workout SD', month: 'Workout SD' },
    training: { year: 'Training Days', month: 'Training' },
    wake: { year: 'Wake SD', month: 'Wake SD' },
};

const meditation = HABITS.find(habit => habit.key === 'meditation')!;
const training = HABITS.find(habit => habit.key === 'training')!;

/** A period's rounded weekly average. Meditation is a bare number, as the ledger has always shown it. */
function cell(habit: Habit, weeks: WeeklyHabits[]): string {
    const { mean } = average(weeks, habit);
    return habit.key === 'meditation' && mean !== null ? String(Math.round(mean)) : formatLevel(habit, mean);
}

function HeadRow({ first, note }: { first: string; note: string }) {
    return (
        <tr>
            <th scope="col">{first}</th>
            {HABITS.map(habit => (
                <th key={habit.key} scope="col" data-habit={habit.key}>
                    <span className="hb-habit-dot" aria-hidden="true" />
                    {COLUMNS[habit.key][first === 'Month' ? 'month' : 'year']}<br />({note})
                </th>
            ))}
        </tr>
    );
}

interface HabitsLedgerProps {
    /** One year's weeks, oldest first. */
    weeks: WeeklyHabits[];
    year: number;
    /** False once the year is over. */
    yearToDate: boolean;
}

/** A year's weekly averages: the whole year in one row, then month by month, with totals where totals apply. */
export function HabitsLedger({ weeks, year, yearToDate }: HabitsLedgerProps) {
    const months = byMonth(weeks);
    const span = yearToDate ? 'Year-to-date' : 'Full-year';
    const count = `${weeks.length} ${weeks.length === 1 ? 'week' : 'weeks'}`;
    const days = formatLevel(training, total(weeks, training));
    const sessions = formatLevel(meditation, total(weeks, meditation));
    const firstMonth = monthName(months[0]?.month ?? 0, true);
    const lastMonth = monthName(months[months.length - 1]?.month ?? 0, true);

    return (
        <section className="hb-section border-t border-line" aria-labelledby="hb-tracker-heading">
            <div className="hb-section-head">
                <div className="hb-section-title-col">
                    <p className="hb-kicker">How do the months compare side by side?</p>
                    <h2 id="hb-tracker-heading" className="title-lg">
                        {yearToDate ? `Weekly Progress Tracker - ${year}` : `${year} Year Summary`}
                    </h2>
                </div>
                <div className="hb-section-desc-col">
                    <p className="hb-section-desc">
                        {span} weekly averages across all {weeks.length} tracked weeks, plus an expandable month-by-month breakdown showing each month's weekly averages and full-year totals where totals apply.
                    </p>
                </div>
            </div>

            <div className="hb-card-stack">
                <article className="hb-card" aria-labelledby="hb-ledger-card-title">
                    <div className="hb-card-eyebrow">
                        <p className="hb-method-label">Descriptive summary</p>
                        <p className="hb-scope-meta">{year} · {count} · {yearToDate ? 'YTD' : 'full-year'} &amp; monthly ledger</p>
                    </div>
                    <h3 id="hb-ledger-card-title" className="hb-card-title">{span} averages and monthly ledger</h3>
                    <p className="hb-card-desc">
                        Averages per week: first for the {yearToDate ? 'year so far' : 'whole year'}, then month by month. (5w) next to a month is the number of weeks counted.
                    </p>

                    <div className="hb-table-scroll" tabIndex={0} role="region" aria-label={`${span} ${year} weekly averages table`}>
                        <table className="hb-table">
                            <caption className="sr-only">
                                {span} {year} weekly averages across {weeks.length} tracked weeks for sleep consistency, meditation sessions, workout consistency, training days, and wake stability
                            </caption>
                            <thead><HeadRow first="Period" note="weekly avg" /></thead>
                            <tbody>
                                <tr>
                                    <th scope="row">{yearToDate ? 'Year to Date' : 'Year Average'}<span className="hb-wks">({count})</span></th>
                                    {HABITS.map(habit => <td key={habit.key}>{cell(habit, weeks)}</td>)}
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <details className="hb-disclosure">
                        <summary className="hb-disclosure-summary">
                            <span className="hb-when-closed">Show monthly breakdown</span>
                            <span className="hb-when-open">Hide monthly breakdown</span>
                        </summary>
                        <div className="hb-table-scroll" tabIndex={0} role="region" aria-label={`Monthly ${year} averages and year totals table`}>
                            <table className="hb-table">
                                <caption className="sr-only">
                                    Monthly weekly averages from {firstMonth} to {lastMonth} {year} and full-year totals for logged training days and meditation sessions; timing spread columns have no year total
                                </caption>
                                <thead><HeadRow first="Month" note="avg" /></thead>
                                <tbody>
                                    {months.map(({ month, weeks: monthWeeks }) => (
                                        <tr key={month}>
                                            <th scope="row">{monthName(month)}<span className="hb-wks">({monthWeeks.length}w)</span></th>
                                            {HABITS.map(habit => <td key={habit.key}>{cell(habit, monthWeeks)}</td>)}
                                        </tr>
                                    ))}
                                    <tr className="hb-total-row">
                                        <th scope="row">Year Total</th>
                                        {HABITS.map(habit => habit.kind === 'spread'
                                            ? <td key={habit.key} className="hb-na" aria-label="Not applicable - timing spread does not sum">-</td>
                                            : <td key={habit.key}>{formatLevel(habit, total(weeks, habit))}</td>)}
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </details>

                    <p className="hb-card-footer">
                        <strong>Reading the ledger:</strong> every cell is a rounded average per week for that period. Year Total adds up the logged training days ({days}) and meditation sessions ({sessions}). The ± columns are spreads in minutes (SD); they cannot be added up, so they show <code>-</code>.
                    </p>
                </article>
            </div>
        </section>
    );
}
