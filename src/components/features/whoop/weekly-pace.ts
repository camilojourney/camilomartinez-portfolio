import { mondayFor, validStrain } from './weekly-recovery';
import { mean } from './fitness-stats';

/**
 * Weekly Average Strain vs. Recent Pace: the rules behind the chart.
 * Weeks run Monday to Sunday. A week with 5+ recorded days is qualifying, 3-4 is partial
 * (shown, never used as a reference) and 0-2 is a gap (no weekly mean at all).
 */

const DAY_MS = 86_400_000;
const QUALIFYING_DAYS = 5;
const PARTIAL_DAYS = 3;
/** A reference is the last 4 qualifying weeks found in the previous 6 weeks; it needs at least 3. */
const WINDOW_WEEKS = 6;
const REFERENCE_WEEKS = 4;
const MIN_REFERENCE_WEEKS = 3;
const ESTIMATE_WEEKS = 3;
/** This many thin weeks in a row and the earlier weeks stop being a reference. */
const RESET_AFTER_THIN_WEEKS = 3;

const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export interface StrainWeek {
    weekStart: string;
    measuredDays: number;
    /** Mean of the daily means; none below 3 recorded days. */
    meanStrain: number | null;
}

export interface WeeklyStrainHistory {
    /** Latest recorded day. */
    asOf: string;
    /** Every Monday week from the first to the latest recorded one, none skipped. */
    weeks: StrainWeek[];
}

export type WeekKind = 'qualifying' | 'partial' | 'gap';
export type WeekStatus = 'above' | 'below' | 'within';

export interface RecentRange {
    min: number;
    max: number;
    avg: number;
    /** Qualifying weeks behind the range (3 or 4). */
    n: number;
    /** True on a week that is not qualifying itself: the range is carried across it. */
    carried: boolean;
}

export interface PaceWeek {
    start: string;
    days: number;
    mean: number | null;
    kind: WeekKind;
    /** The latest week, while it still has days to come. */
    open: boolean;
    band: RecentRange | null;
    status: WeekStatus | null;
    /** Gap weeks only: the mean of the last three qualifying weeks. Never used as a reference. */
    estimate: number | null;
}

export interface NextWeekRange {
    start: string;
    min: number;
    max: number;
    avg: number;
    n: number;
}

export interface WeeklyPace {
    weeks: PaceWeek[];
    next: NextWeekRange | null;
}

/** Mean valid strain per day. Zeros, out-of-range readings and unreadable dates are left out first. */
export function dailyStrainMeans(readings: ReadonlyArray<readonly [date: string, strain: number]>) {
    const days = new Map<string, number[]>();
    for (const [date, strain] of readings) {
        if (!validStrain(strain) || !mondayFor(date)) continue;
        const values = days.get(date) ?? [];
        values.push(strain);
        days.set(date, values);
    }
    return new Map([...days].map(([date, values]) => [date, mean(values)] as const));
}

/** Monday weeks from the first to the latest recorded day; none when nothing was recorded. */
export function weeklyStrainHistory(readings: ReadonlyArray<readonly [date: string, strain: number]>): WeeklyStrainHistory | null {
    const days = dailyStrainMeans(readings);
    const dates = [...days.keys()].sort();
    const first = dates[0];
    const asOf = dates[dates.length - 1];
    if (!first || !asOf) return null;
    const byWeek = new Map<string, number[]>();
    for (const [date, value] of days) {
        const week = mondayFor(date)!;
        byWeek.set(week, [...(byWeek.get(week) ?? []), value]);
    }
    const weeks: StrainWeek[] = [];
    for (let start = utc(mondayFor(first)!); start <= utc(mondayFor(asOf)!); start += 7 * DAY_MS) {
        const values = byWeek.get(isoDate(start)) ?? [];
        weeks.push({
            weekStart: isoDate(start),
            measuredDays: values.length,
            meanStrain: values.length >= PARTIAL_DAYS ? mean(values) : null,
        });
    }
    return { asOf, weeks };
}

function weekKind(days: number, weeklyMean: number | null): WeekKind {
    if (weeklyMean === null || days < PARTIAL_DAYS) return 'gap';
    return days >= QUALIFYING_DAYS ? 'qualifying' : 'partial';
}

/** The timeline: first recorded week to the latest recorded day. Nothing before tracking, no forecast. */
function recordedWeeks(history: WeeklyStrainHistory | null): PaceWeek[] {
    const asOf = history ? utc(history.asOf) : NaN;
    const rows = (history?.weeks ?? [])
        .filter(week => Number.isFinite(utc(week.weekStart)))
        .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
    const first = rows.findIndex(week => week.measuredDays > 0);
    let last = rows.length - 1;
    while (last >= 0 && (rows[last]!.measuredDays === 0 || utc(rows[last]!.weekStart) > asOf)) last--;
    if (first < 0 || last < first) return [];
    return rows.slice(first, last + 1).map((week, index, kept) => {
        const weeklyMean = Number.isFinite(week.meanStrain) ? week.meanStrain : null;
        const kind = weekKind(week.measuredDays, weeklyMean);
        return {
            start: week.weekStart,
            days: week.measuredDays,
            mean: kind === 'gap' ? null : weeklyMean,
            kind,
            open: index === kept.length - 1 && utc(week.weekStart) + 6 * DAY_MS > asOf,
            band: null,
            status: null,
            estimate: null,
        };
    });
}

interface Reference {
    index: number;
    mean: number;
}

const rangeOf = (means: number[]) => ({ min: Math.min(...means), max: Math.max(...means), avg: mean(means), n: means.length });

function statusAgainst(weeklyMean: number, band: RecentRange): WeekStatus {
    if (weeklyMean > band.max) return 'above';
    return weeklyMean < band.min ? 'below' : 'within';
}

/** Gives one week its recent range, its status (qualifying weeks only) and its estimate (gap weeks only). */
function applyRecentRange(week: PaceWeek, recent: readonly Reference[]) {
    const references = recent.slice(-REFERENCE_WEEKS);
    if (references.length < MIN_REFERENCE_WEEKS) return;
    week.band = { ...rangeOf(references.map(ref => ref.mean)), carried: week.kind !== 'qualifying' };
    if (week.kind === 'qualifying') week.status = statusAgainst(week.mean!, week.band);
    if (week.kind === 'gap') week.estimate = mean(recent.slice(-ESTIMATE_WEEKS).map(ref => ref.mean));
}

/** The same rule one week ahead. The running week waits until it is complete. */
function nextWeekRange(weeks: readonly PaceWeek[], recent: readonly Reference[]): NextWeekRange | null {
    const latest = weeks[weeks.length - 1];
    if (!latest) return null;
    const pool = recent
        .filter(ref => ref.index >= weeks.length - WINDOW_WEEKS && !weeks[ref.index]!.open)
        .slice(-REFERENCE_WEEKS)
        .map(ref => ref.mean);
    if (pool.length < MIN_REFERENCE_WEEKS) return null;
    return { start: isoDate(utc(latest.start) + 7 * DAY_MS), ...rangeOf(pool) };
}

export function weeklyPace(history: WeeklyStrainHistory | null): WeeklyPace {
    const weeks = recordedWeeks(history);
    let recent: Reference[] = [];
    let thin = 0;
    weeks.forEach((week, index) => {
        const qualifies = week.kind === 'qualifying';
        // Order matters: the reset and the six-week window apply before this week reads its reference,
        // and the week joins the references only afterwards, so it is never compared with itself.
        if (!qualifies && ++thin === RESET_AFTER_THIN_WEEKS) recent = [];
        recent = recent.filter(ref => ref.index >= index - WINDOW_WEEKS);
        applyRecentRange(week, recent);
        if (qualifies) {
            recent.push({ index, mean: week.mean! });
            thin = 0;
        }
    });
    return { weeks, next: nextWeekRange(weeks, recent) };
}

/** The year a week is shown under. The first week of tracking counts with the year most of it falls in. */
export function weekYear(weeks: readonly PaceWeek[], week: PaceWeek): number {
    const first = weeks[0] ? new Date(utc(weeks[0].start) + 6 * DAY_MS).getUTCFullYear() : -Infinity;
    return Math.max(first, new Date(utc(week.start)).getUTCFullYear());
}

export const paceYears = (weeks: readonly PaceWeek[]) => [...new Set(weeks.map(week => weekYear(weeks, week)))];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const one = (value: number) => value.toFixed(1);

export function weekLabel(start: string): string {
    const day = new Date(utc(start));
    return `Week of ${MONTHS[day.getUTCMonth()]} ${day.getUTCDate()}, ${day.getUTCFullYear()}`;
}

const rangeText = (band: RecentRange) => `${one(band.min)}-${one(band.max)} (mean ${one(band.avg)}, ${band.n} weeks)`;

function qualifyingLines(week: PaceWeek): string[] {
    const lines = [`Mean ${one(week.mean!)}`];
    if (!week.band || !week.status) return [...lines, 'No recent range yet: it needs 3 qualifying weeks in the previous 6'];
    const position = { above: 'Above', below: 'Below', within: 'Within' }[week.status];
    return [...lines, `${position} recent range ${rangeText(week.band)}`];
}

function thinWeekLines(week: PaceWeek): string[] {
    if (week.kind === 'partial') return [`Mean of recorded days ${one(week.mean!)}`, 'Not a full-week estimate', 'No status for partial weeks'];
    if (week.estimate === null) return ['No weekly mean is shown for 0-2 recorded days'];
    return [`Estimate ${one(week.estimate)} = average of the previous 3 qualifying weeks`, 'Estimate only, no status'];
}

const KIND_NAMES: Record<WeekKind, string> = { qualifying: 'Qualifying', partial: 'Partial', gap: 'Gap (insufficient data)' };

/** The two readout rows for a week: what it is, then what it measured. Each row is a list of parts. */
export function weekReadout(week: PaceWeek): [string[], string[]] {
    const head = [weekLabel(week.start) + (week.open ? ' (so far)' : ''), `${week.days}/7 recorded days`, KIND_NAMES[week.kind]];
    if (week.kind === 'qualifying') return [head, qualifyingLines(week)];
    const body = thinWeekLines(week);
    return [head, week.band ? [...body, `Carried recent range ${rangeText(week.band)}`] : body];
}

export function nextWeekReadout(next: NextWeekRange): [string[], string[]] {
    return [
        [`Next week (${weekLabel(next.start).replace('Week', 'week')})`, `Suggested range ${one(next.min)}-${one(next.max)}`],
        [`Average ${one(next.avg)} across your last ${next.n} full weeks`, 'Your recent pace, not a health target'],
    ];
}

export interface ReadoutLine {
    text: string;
    /** 0 = the heading row, 1 = the detail row. */
    row: number;
}

/**
 * Breaks the readout rows into lines that fit. Parts are joined with a middle dot and a line breaks
 * between parts first; a part wider than the line breaks between its words.
 */
export function wrapReadout(rows: readonly string[][], fits: (text: string, row: number) => boolean): ReadoutLine[] {
    const lines: ReadoutLine[] = [];
    rows.forEach((parts, row) => {
        let current = '';
        for (const part of parts) {
            const joined = current ? `${current} \u00b7 ${part}` : part;
            if (fits(joined, row)) { current = joined; continue; }
            if (current) lines.push({ text: current, row });
            current = '';
            for (const word of part.split(' ')) {
                const grown = current ? `${current} ${word}` : word;
                if (current && !fits(grown, row)) { lines.push({ text: current, row }); current = word; }
                else current = grown;
            }
        }
        if (current) lines.push({ text: current, row });
    });
    return lines;
}

export interface PaceSummaryCell {
    label: string;
    value: string;
    note: string;
}

const meanOfWeeks = (weeks: readonly PaceWeek[]) => weeks.length ? one(mean(weeks.map(week => week.mean!))) : 'n/a';

/** The four cells under the chart. `shown` is the weeks in view; `viewName` is 'all' or a year. */
export function paceSummary(pace: WeeklyPace, shown: readonly PaceWeek[], viewName: string): PaceSummaryCell[] {
    const latest = pace.weeks.slice(-12);
    const qualifying = latest.filter(week => week.kind === 'qualifying');
    const above = latest.filter(week => week.status === 'above').length;
    const scope = viewName === 'all' ? 'All qualifying weeks' : `${viewName} qualifying weeks`;
    const next = pace.next;
    return [
        { label: `Last ${latest.length} Weeks`, value: `${qualifying.length} of ${latest.length}`, note: 'Qualifying (5+ days)' },
        { label: 'Above Recent Range', value: `${above} of ${latest.length}`, note: `Qualifying weeks, last ${latest.length}` },
        { label: 'Average Strain', value: meanOfWeeks(qualifying), note: `${scope}: ${meanOfWeeks(shown.filter(week => week.kind === 'qualifying'))}` },
        next
            ? { label: 'Next week: suggested range', value: `${one(next.min)}-${one(next.max)}`, note: `Average ${one(next.avg)} of your last ${next.n} full weeks` }
            : { label: 'Next week: suggested range', value: 'Not enough recent weeks', note: 'Needs 3 full weeks in the last 6' },
    ];
}
