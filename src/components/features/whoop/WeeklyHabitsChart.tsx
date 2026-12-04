import { HabitChart } from './HabitChart';
import { InfoPopover } from './InfoPopover';
import {
    HABITS, average, change, comparisonWindows, direction, formatChange, formatDay, formatLevel, formatPercent, monthSpan,
    yearAnchor, yearOf, type Average, type Change, type Habit, type HabitKey, type WeeklyHabits,
} from './habit-stats';

const CHARTS: Record<HabitKey, { title: string; desc: string; legend: string; what: string; valueName: string; records?: string }> = {
    sleep: {
        title: 'Sleep Consistency', desc: 'Recovery routine stability - lower variance is better',
        legend: 'Weekly bedtime spread (SD, minutes)', what: 'bedtime', valueName: 'Std Dev', records: 'nights',
    },
    meditation: {
        title: 'Meditation Sessions per Week', desc: 'Mental clarity for problem-solving',
        legend: 'Logged meditation sessions per week', what: 'meditation sessions', valueName: 'Meditation Sessions',
    },
    workout: {
        title: 'Workout Consistency', desc: 'Reliable routine = reliable output - lower variance is better',
        legend: 'Weekly workout start-time spread (SD, minutes)', what: 'workout start-time', valueName: 'Std Dev', records: 'workouts',
    },
    training: {
        title: 'Training Days per Week', desc: 'Building strength for longevity',
        legend: 'Logged training days per week', what: 'training days', valueName: 'Training Days',
    },
    wake: {
        title: 'Wake Stability', desc: 'Consistent morning routine - lower variance is better',
        legend: 'Weekly wake-time spread (SD, minutes)', what: 'wake-time', valueName: 'Std Dev', records: 'nights',
    },
};

const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;

interface CardStats {
    year: number;
    yearToDate: boolean;
    /** Every week of the year, the running one included. */
    yearWeeks: WeeklyHabits[];
    whole: Average;
    /** The last four ended weeks and the 24 before them. */
    recent: WeeklyHabits[];
    baseline: WeeklyHabits[];
    recentAverage: Average;
    baselineAverage: Average;
    diff: Change | null;
}

/** The chart read out in one sentence, for people who do not see it. */
function spokenChart(habit: Habit, stats: CardStats): string {
    const { year, yearWeeks, whole, recent, recentAverage, baselineAverage, diff, baseline } = stats;
    const { what, records } = CHARTS[habit.key];
    const spread = habit.kind === 'spread';
    const level = (mean: number) => (spread ? `${Math.round(mean)} minutes` : formatLevel(habit, mean, true));
    let sentence = spread
        ? `Bar chart of weekly ${what} spread (sample SD in minutes) across ${plural(whole.weeks, 'tracked week')} of ${year}`
        : `Line chart of weekly logged ${what} across ${plural(whole.weeks, 'week')} of ${year} (${formatDay(yearWeeks[0]?.weekStart ?? '')} to ${formatDay(yearWeeks[yearWeeks.length - 1]?.weekStart ?? '')})`;
    if (whole.mean !== null) sentence += `, averaging ${spread ? 'plus or minus ' : ''}${level(whole.mean)}${spread ? '' : ' per week'}`;
    if (recentAverage.mean !== null) {
        sentence += `, ${level(recentAverage.mean)} over the last 4 weeks`;
        if (recentAverage.weeks < recent.length) sentence += ` (${plural(recentAverage.weeks, 'week')} with 2+ ${records})`;
        if (diff && baselineAverage.mean !== null) {
            const way = direction(habit, diff.delta);
            const printed = formatChange(habit, diff.delta, true);
            const word = !spread || way === 'flat' ? '' : way === 'up' ? ' wider' : ' tighter';
            sentence += ` versus a prior 6-month ${monthSpan(baseline, true)} baseline of ${level(baselineAverage.mean)} (${printed}${word})`;
        }
    }
    return `${sentence}.`;
}

function LastFourChange({ habit, stats }: { habit: Habit; stats: CardStats }) {
    const { diff, recent, recentAverage } = stats;
    if (!diff) return null;
    const way = direction(habit, diff.delta);
    const spread = habit.kind === 'spread';
    // Tighter timing and more logged activity read as good; the reverse as a caution.
    const good = spread ? way === 'down' : way === 'up';
    const tone = way === 'flat' ? '' : good ? ' hb-delta-pos' : ' hb-delta-neg';
    const word = !spread || way === 'flat' ? 'vs 6m' : way === 'up' ? 'wider' : 'tighter';
    const partial = recentAverage.weeks < recent.length ? `· ${recentAverage.weeks} of ${recent.length} wks` : '';
    return (
        <p className={`hb-stat-delta${tone}`}>
            {way !== 'flat' && <span className={`hb-arrow hb-arrow-${way}`} aria-hidden="true" />}
            {formatChange(habit, diff.delta)}{diff.percent === null ? '' : ` (${formatPercent(diff.percent)})`}{' '}
            <span className="hb-delta-note">{word}</span>
            {partial && <>{' '}<span className="hb-delta-note hb-nowrap">{partial}</span></>}
        </p>
    );
}

function HabitCard({ habit, stats }: { habit: Habit; stats: CardStats }) {
    const { year, yearToDate, yearWeeks, whole, baseline, recentAverage, baselineAverage } = stats;
    const chart = CHARTS[habit.key];
    const spread = habit.kind === 'spread';
    const titleId = `hb-chart-${habit.key}-title`;
    const measure = spread ? 'spread in minutes (SD)' : `${habit.unit}s / week`;
    return (
        <article className="hb-card" data-habit={habit.key} aria-labelledby={titleId}>
            <div className="hb-card-eyebrow">
                <p className="hb-method-label">Descriptive summary</p>
                <p className="hb-scope-meta">{year} · {plural(whole.weeks, 'week')} · {measure}</p>
            </div>
            <div className="hb-card-title-row">
                <span className="hb-title-chip" aria-hidden="true" />
                <h3 id={titleId} className="hb-card-title">{chart.title}</h3>
            </div>
            <p className="hb-card-desc">{chart.desc}</p>

            <div className="hb-stat-strip">
                <div className="hb-stat-item">
                    <p className="hb-stat-label">{spread ? 'Average Spread (SD)' : 'Weekly Average'}</p>
                    <p className="hb-stat-value hb-stat-value-primary">{formatLevel(habit, whole.mean, true)}</p>
                    <p className="hb-stat-sub">{yearToDate ? `${year} YTD` : `${year} full year`}</p>
                </div>
                <div className="hb-stat-item">
                    <p className="hb-stat-label">Last 4 Weeks</p>
                    <p className="hb-stat-value">{formatLevel(habit, recentAverage.mean, true)}</p>
                    <LastFourChange habit={habit} stats={stats} />
                </div>
                <div className="hb-stat-item">
                    <p className="hb-stat-label">Prior 6-Mo Baseline</p>
                    <p className="hb-stat-value">{formatLevel(habit, baselineAverage.mean, true)}</p>
                    <p className="hb-stat-sub">
                        {baselineAverage.weeks ? `${monthSpan(baseline)} · ${baselineAverage.weeks} ${baselineAverage.weeks === 1 ? 'wk' : 'wks'}` : 'No earlier weeks'}
                    </p>
                </div>
                <div className="hb-stat-item">
                    <p className="hb-stat-label">Weeks Tracked</p>
                    <p className="hb-stat-value hb-stat-value-muted">{whole.weeks}</p>
                    <p className="hb-stat-sub">{spread ? `of ${yearWeeks.length} wks` : monthSpan(yearWeeks)}</p>
                </div>
            </div>

            <div className="hb-chart-scroll" tabIndex={0} role="region" aria-label={`${chart.title} chart, scrollable on narrow screens`}>
                <HabitChart habit={habit} weeks={yearWeeks} mean={whole.mean} label={spokenChart(habit, stats)} valueName={chart.valueName} />
            </div>

            <div className="hb-chart-legend" aria-hidden="true">
                <span className="hb-legend-item"><span className={spread ? 'hb-swatch-bar' : 'hb-swatch-line'} />{chart.legend}</span>
                {whole.mean !== null && (
                    <span className="hb-legend-item">
                        <span className="hb-swatch-avg" />
                        {year} {spread ? 'average spread' : 'weekly average'} ({formatLevel(habit, whole.mean, true)})
                    </span>
                )}
            </div>
        </article>
    );
}

interface WeeklyHabitsChartProps {
    /** Every stored week, oldest first. */
    weeks: WeeklyHabits[];
    year: number;
    /** The start of the newest week that has ended, YYYY-MM-DD. */
    lastCompleted: string;
    /** False once the year is over. */
    yearToDate: boolean;
}

/** One chart per habit for a year, each with its average, its last four weeks and the 6 months before them. */
export function WeeklyHabitsChart({ weeks, year, lastCompleted, yearToDate }: WeeklyHabitsChartProps) {
    const yearWeeks = weeks.filter(week => yearOf(week.weekStart) === year);
    const anchor = yearAnchor(weeks, year, lastCompleted);
    const { recent, baseline } = anchor ? comparisonWindows(weeks, anchor) : { recent: [], baseline: [] };

    return (
        <section className="hb-section border-t border-line" aria-labelledby="hb-timing-heading">
            <div className="hb-section-head">
                <div className="hb-section-title-col">
                    <p className="hb-kicker">How steady were my daily anchor times?</p>
                    <h2 id="hb-timing-heading" className="title-lg">Timing through the week</h2>
                </div>
                <div className="hb-section-desc-col hb-desc-more">
                    <p className="hb-section-desc">
                        One chart per habit, week by week across {year}. Shorter bars mean a steadier routine; higher lines mean more logged activity.
                    </p>
                    <InfoPopover label="More information" iconOnly className="hb-more">
                        <p>
                            <strong>Bars (sleep, workout, wake):</strong> how much that time of day moved around within the week, in minutes (sample standard deviation, SD). Weeks with fewer than two records are left out rather than drawn as zero.
                        </p>
                        <p>
                            <strong>Lines (meditation, training):</strong> sessions and days per week, using only workouts and sessions recorded in WHOOP or Strava. An unlogged day shows as zero rather than proof of rest.
                        </p>
                    </InfoPopover>
                </div>
            </div>

            <div className="hb-card-stack">
                {HABITS.map(habit => {
                    const recentAverage = average(recent, habit);
                    const baselineAverage = average(baseline, habit);
                    return (
                        <HabitCard key={`${year}-${habit.key}`} habit={habit} stats={{
                            year, yearToDate, yearWeeks, whole: average(yearWeeks, habit), recent, baseline,
                            recentAverage, baselineAverage, diff: change(recentAverage.mean, baselineAverage.mean),
                        }} />
                    );
                })}
            </div>
        </section>
    );
}
