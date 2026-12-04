import {
    HABITS, average, change, comparisonWindows, direction, formatChange, formatLevel, formatPercent, formatWeekRange,
    monthSpan, yearOf, type Average, type Habit, type HabitKey, type WeeklyHabits,
} from './habit-stats';

const CELLS: Record<HabitKey, { emoji: string; name: string; sub: string; missing?: string }> = {
    sleep: { emoji: '🌙', name: 'Sleep', sub: 'Bedtime variability', missing: '≤1 data point' },
    meditation: { emoji: '🧘', name: 'Meditation', sub: 'Sessions logged' },
    workout: { emoji: '🏃', name: 'Workout', sub: 'Start-time variability', missing: '≤1 workout' },
    training: { emoji: '💪', name: 'Training', sub: 'Building strength' },
    wake: { emoji: '☀️', name: 'Wake', sub: 'Wake time variability', missing: '≤1 data point' },
};

const NO_WEEK = 'No data for last week';

/** The baseline as a reader meets it: "±49 min", or "2.3 days per week" for a count. */
function baselineLevel(habit: Habit, mean: number, spoken = false): string {
    if (habit.kind === 'count') return `${formatLevel(habit, mean, true)} per week`;
    return spoken ? `plus or minus ${Math.round(mean)} minutes` : formatLevel(habit, mean);
}

/** The indicator read out in full, for people who do not see the arrow. */
function spokenChange(habit: Habit, delta: number, percent: number | null, baseline: string, months: string): string {
    const way = direction(habit, delta);
    const versus = `versus the prior 6-month baseline of ${baseline} (${months} weekly average).`;
    if (way === 'flat') return `No change ${versus}`;
    // The arrow's word carries the sign, so the amount is read without one.
    const amount = formatChange(habit, Math.abs(delta), true).slice(1);
    const words = habit.kind === 'spread' ? { up: 'wider', down: 'tighter' } : { up: 'higher', down: 'lower' };
    const share = percent === null ? '' : ` ${Math.abs(percent)}% ${words[way]},`;
    return `${way === 'up' ? 'Up' : 'Down'} ${amount},${share} ${versus}`;
}

function Indicator({ habit, value, baseline, months }: {
    habit: Habit; value: number | null; baseline: Average; months: { short: string; long: string };
}) {
    const diff = change(value, baseline.mean);
    if (!diff || baseline.mean === null) return null;
    const way = direction(habit, diff.delta);
    const printed = formatChange(habit, diff.delta);
    const share = diff.percent === null ? '' : ` (${formatPercent(diff.percent)})`;
    const title = `This week ${formatLevel(habit, value)} vs prior 6-month baseline ${baselineLevel(habit, baseline.mean)} (${months.short} weekly average): ${printed}${share}`;
    return (
        <p className="hb-kpi-delta" title={title}>
            <span className="hb-kpi-delta-num" aria-hidden="true">
                {way !== 'flat' && <span className={`hb-arrow hb-arrow-${way}`} />}
                {printed}
            </span>
            <span className="hb-kpi-delta-base" aria-hidden="true">vs 6m</span>
            <span className="sr-only">
                {spokenChange(habit, diff.delta, diff.percent, baselineLevel(habit, baseline.mean, true), months.long)}
            </span>
        </p>
    );
}

interface HabitsPastWeekProps {
    /** Every stored week, oldest first. */
    weeks: WeeklyHabits[];
    /** The start of the newest week that has ended, YYYY-MM-DD. */
    lastCompleted: string;
}

/** The newest ended week, habit by habit, each beside how it differs from the prior 6-month baseline. */
export function HabitsPastWeek({ weeks, lastCompleted }: HabitsPastWeekProps) {
    const week = weeks.find(candidate => candidate.weekStart === lastCompleted);
    const range = week ? formatWeekRange(week) : null;
    const baseline = week ? comparisonWindows(weeks, lastCompleted).baseline : [];
    const months = { short: monthSpan(baseline), long: monthSpan(baseline, true) };
    const cells = HABITS.map(habit => {
        const value = week ? habit.read(week) : null;
        const habitBaseline = average(baseline, habit);
        return { habit, value, baseline: habitBaseline, compared: value !== null && habitBaseline.mean !== null };
    });

    return (
        <section className="hb-section hb-section-first" aria-labelledby="hb-summary-heading">
            <div className="hb-section-head">
                <div className="hb-section-title-col">
                    <p className="hb-kicker">How did the latest recorded week go?</p>
                    <h2 id="hb-summary-heading" className="title-lg">Past Week Summary</h2>
                </div>
            </div>

            <div className="hb-card-stack">
                <article className="hb-card" aria-labelledby="hb-summary-card-title">
                    <div className="hb-card-eyebrow">
                        <p className="hb-method-label">Descriptive summary</p>
                        <p className="hb-scope-meta">
                            {week ? `${range}, ${yearOf(week.weekEnd)} · Latest recorded week` : NO_WEEK}
                        </p>
                    </div>
                    <h3 id="hb-summary-card-title" className="hb-card-title">
                        {range ? `Five tracked habits (${range})` : 'Five tracked habits'}
                    </h3>
                    <p className="hb-card-desc">
                        {week
                            ? `What I logged in the latest recorded week of ${yearOf(week.weekStart)}: meditation sessions and training days, plus how much my bedtime, workout start and wake time moved around during the week (± minutes; lower is steadier). No health outcome is tested here.`
                            : 'Nothing is stored for last week yet. The cells fill in after the next WHOOP refresh.'}
                    </p>

                    <div className="hb-kpi-grid">
                        {cells.map(({ habit, value, baseline: habitBaseline }) => {
                            const cell = CELLS[habit.key];
                            return (
                                <div key={habit.key} className="hb-kpi-cell" data-habit={habit.key}>
                                    <div className="hb-kpi-head">
                                        <span className="hb-kpi-emoji" aria-hidden="true">{cell.emoji}</span>
                                        <h4 className="hb-kpi-name">{cell.name}</h4>
                                    </div>
                                    <p className="hb-kpi-sub">{cell.sub}</p>
                                    <div className="hb-kpi-val-row">
                                        <p className="hb-kpi-val">{formatLevel(habit, value)}</p>
                                        <Indicator habit={habit} value={value} baseline={habitBaseline} months={months} />
                                    </div>
                                    <p className="hb-kpi-period">
                                        {!range ? NO_WEEK : value === null && cell.missing ? cell.missing : range}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                    {cells.some(cell => cell.compared) && (
                        <p className="hb-kpi-note">
                            <span className="hb-kpi-note-mark" aria-hidden="true">
                                <span className="hb-arrow hb-arrow-up" />
                                <span className="hb-arrow hb-arrow-down" />
                            </span>
                            This week vs the prior 6-month baseline (6m): the {months.short} weekly average.
                        </p>
                    )}
                </article>
            </div>
        </section>
    );
}
