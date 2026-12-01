import { blockShuffleTest, intervalHalfWidth, linearFit, mean, meanAndSe, type LinearFit, type ShuffleTest } from './fitness-stats';
import type { ComparisonSeries, WeeklyPoint } from './weekly-recovery';

/**
 * Strain against the next morning: what the scatter charts, the Day vs. Week table and the
 * strain-band chart show. Every figure is worked out here from the paired days, on the server.
 */

export const OUTCOMES = ['recovery', 'hrv', 'sleep', 'rem'] as const;
export type OutcomeKey = typeof OUTCOMES[number];
export type Period = 'day' | 'week';

export interface OutcomePoint {
    /** Strain day, or the Monday of the week. */
    date: string;
    /** Strain of the day, or the mean daily strain of the week. */
    x: number;
    value: number;
}

export interface OutcomeView {
    /** [strain, outcome] pairs, rounded for drawing. */
    points: Array<[x: number, value: number]>;
    fit: LinearFit | null;
    test: ShuffleTest | null;
    /** Top of the vertical axis. */
    ceiling: number;
    /** Values below the first are the low group, below the second the middle group. */
    cutoffs: [number, number];
}

export type OutcomeAnalysis = Record<OutcomeKey, Record<Period, OutcomeView>>;

const PERCENT: ReadonlySet<OutcomeKey> = new Set(['recovery', 'sleep']);
/** WHOOP's recovery zones; the other outcomes are split into thirds of the values in view. */
const RECOVERY_ZONES: [number, number] = [34, 67];
const BLOCK_SIZE: Record<Period, number> = { day: 7, week: 4 };
const round2 = (value: number) => Math.round(value * 100) / 100;

export const isPercent = (key: OutcomeKey) => PERCENT.has(key);

/** Plottable points in time order. A week's strain is its mean daily strain. */
export function outcomePoints(rows: readonly WeeklyPoint[]): OutcomePoint[] {
    return rows
        .map(row => ({ date: row.week, x: row.strainSum / row.days, value: row.value }))
        .filter(point => point.x > 0 && point.x <= 21 && Number.isFinite(point.value) && point.value >= 0)
        .sort((a, b) => a.date.localeCompare(b.date));
}

function axisCeiling(points: readonly OutcomePoint[], key: OutcomeKey): number {
    if (isPercent(key)) return 100;
    return points.reduce((ceiling, point) => Math.max(ceiling, Math.ceil(point.value / 40) * 40), 40);
}

function groupCutoffs(points: readonly OutcomePoint[], key: OutcomeKey): [number, number] {
    if (key === 'recovery' || !points.length) return RECOVERY_ZONES;
    const values = points.map(point => point.value).sort((a, b) => a - b);
    return [values[Math.floor((values.length - 1) / 3)]!, values[Math.floor((values.length - 1) * 2 / 3)]!];
}

function outcomeView(rows: readonly WeeklyPoint[], key: OutcomeKey, period: Period): OutcomeView {
    const points = outcomePoints(rows);
    return {
        // The fit and the test read the full-precision values; only what is sent for drawing is rounded.
        fit: linearFit(points),
        test: blockShuffleTest(points, BLOCK_SIZE[period]),
        ceiling: axisCeiling(points, key),
        cutoffs: groupCutoffs(points, key),
        points: points.map(point => [round2(point.x), round2(point.value)]),
    };
}

export function analyzeOutcomes(series: Record<OutcomeKey, ComparisonSeries>): OutcomeAnalysis {
    const view = (key: OutcomeKey) => ({
        day: outcomeView(series[key].day, key, 'day'),
        week: outcomeView(series[key].week, key, 'week'),
    });
    return { recovery: view('recovery'), hrv: view('hrv'), sleep: view('sleep'), rem: view('rem') };
}

/** The part of a strain span over which the trend line stays between zero and the top of the axis; none when it never does. */
export function trendSpan(fit: LinearFit, from: number, to: number, ceiling: number): [from: number, to: number] | null {
    const inside = (strain: number) => { const value = fit.intercept + fit.slope * strain; return value >= 0 && value <= ceiling; };
    if (fit.slope === 0) return inside(from) ? [from, to] : null;
    const atZero = -fit.intercept / fit.slope, atTop = (ceiling - fit.intercept) / fit.slope;
    const start = Math.max(from, Math.min(atZero, atTop)), end = Math.min(to, Math.max(atZero, atTop));
    return start < end ? [start, end] : null;
}

export const hasOutcomePoints = (analysis: OutcomeAnalysis) =>
    OUTCOMES.some(key => analysis[key].day.points.length > 0 || analysis[key].week.points.length > 0);

/** 0 = low group, 1 = middle, 2 = high. */
export const outcomeGroup = (value: number, cutoffs: readonly [number, number]) => value < cutoffs[0] ? 0 : value < cutoffs[1] ? 1 : 2;

const signed = (r: number) => `${r >= 0 ? '+' : ''}${r.toFixed(2)}`;

/** "r = -0.50 · p = 0.010 (n=120)" for the Day vs. Week table. */
export function fitSummary(view: OutcomeView): string {
    if (!view.fit) return 'insufficient data';
    const p = !view.test ? 'n/a' : view.test.p < 0.002 ? 'p < 0.002' : `p = ${view.test.p.toFixed(3)}`;
    return `r = ${signed(view.fit.r)} · ${p} (n=${view.points.length})`;
}

export const shortFit = (view: OutcomeView) => view.fit ? `r=${signed(view.fit.r)}` : 'n/a';
export const isNotable = (view: OutcomeView) => Boolean(view.test && view.test.p < 0.05);

/** The two lines under a scatter chart: the fit, then the shuffle test. */
export function fitLines(view: OutcomeView, period: Period): [string, string] {
    const block = period === 'day' ? '7-day' : '4-week';
    return [
        view.fit
            ? `Live fit: Pearson r = ${view.fit.r.toFixed(2)} (unitless) · ${view.points.length} points`
            : 'Insufficient variation to fit a linear trend.',
        view.test
            ? `Exploratory ${block} fixed-block shuffle: p = ${view.test.p.toFixed(3)} (${view.test.tested} tested; distinct from offline calendar-week study)`
            : 'Not enough complete blocks for a live block shuffle.',
    ];
}

export interface StrainBand {
    /** Strain from `from` up to, not including, `from + 2`. */
    from: number;
    days: number;
    mean: number;
    low: number;
    high: number;
}

export interface StrainBands {
    bands: StrainBand[];
    /** Mean recovery over every paired day, banded or not. */
    average: number;
}

const BAND_STARTS = [4, 6, 8, 10, 12, 14, 16, 18];
const MIN_BAND_DAYS = 10;

/** Next-morning recovery grouped by the strain of the day before, in 2-point bands. */
export function recoveryByStrainBand(days: readonly OutcomePoint[]): StrainBands | null {
    const bands = BAND_STARTS.flatMap(from => {
        const stat = meanAndSe(days.filter(day => day.x >= from && day.x < from + 2).map(day => day.value));
        if (stat.n < MIN_BAND_DAYS) return [];
        const half = intervalHalfWidth(stat);
        return [{ from, days: stat.n, mean: stat.mean, low: stat.mean - half, high: stat.mean + half }];
    });
    return bands.length ? { bands, average: mean(days.map(day => day.value)) } : null;
}
