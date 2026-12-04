// Where each mark of a weekly habit chart sits. Every chart is drawn in one fixed coordinate
// space (1070 wide) that the page scales, so the same numbers hold at every screen width:
// - the plot runs from x 80 to 1040; a spread chart's plot is 160 tall, a count chart's 210;
// - a spread is one bar per week in equal bands; a count is a line through evenly spaced points;
// - the y axis starts at zero and ends at the habit's usual ceiling, or the largest value if higher;
// - the x axis names every second week, and always the newest one;
// - positions are kept to two decimals, far finer than a screen pixel, so the drawing stays small to send.

import type { Habit, HabitKey } from './habit-stats';

export const CHART_WIDTH = 1070;
const LEFT = 80;
const RIGHT = 1040;
const TOP = 5;
/** Room under the plot for the slanted week labels. */
const AXIS_ROOM = 59;
const MAX_BAR = 40;
/** How far past the plot a pointer still counts: a line's first and last points sit right on its edges. */
const EDGE = 8;

/** The usual ceiling and the labelled steps of each habit's y axis, in the habit's unit. */
const AXES: Record<HabitKey, { ceiling: number; ticks: number[] }> = {
    sleep: { ceiling: 120, ticks: [0, 30, 60, 90, 120] },
    meditation: { ceiling: 15, ticks: [0, 3, 6, 9, 12, 15] },
    workout: { ceiling: 180, ticks: [0, 60, 120, 180] },
    training: { ceiling: 7, ticks: [0, 1, 2, 3, 4, 5, 6, 7] },
    wake: { ceiling: 120, ticks: [0, 30, 60, 90, 120] },
};

export interface ChartLayout {
    height: number;
    left: number;
    right: number;
    top: number;
    /** The y of the zero line. */
    bottom: number;
    /** The x of each week's centre. */
    xs: number[];
    /** How wide one week is. */
    band: number;
    barWidth: number;
    y: (value: number) => number;
    yTicks: number[];
}

const round2 = (value: number) => Math.round(value * 100) / 100;

export function chartLayout(habit: Habit, values: (number | null)[]): ChartLayout {
    const { ceiling, ticks } = AXES[habit.key];
    const plot = habit.kind === 'spread' ? 160 : 210;
    const bottom = TOP + plot;
    const top = Math.max(ceiling, ...values.map(value => value ?? 0));
    const count = values.length;
    const width = RIGHT - LEFT;
    // Bars sit in the middle of equal bands; line points run edge to edge, and a lone point sits mid-plot.
    const band = habit.kind === 'spread' || count < 2 ? width / Math.max(count, 1) : width / (count - 1);
    const first = habit.kind === 'spread' || count < 2 ? LEFT + band / 2 : LEFT;
    return {
        height: bottom + AXIS_ROOM,
        left: LEFT,
        right: RIGHT,
        top: TOP,
        bottom,
        xs: values.map((_, index) => round2(first + index * band)),
        band,
        barWidth: Math.min(band * 0.8, MAX_BAR),
        y: value => round2(bottom - (value / top) * plot),
        yTicks: ticks,
    };
}

/** The weeks the x axis names: every second one from the first, ending on the newest. */
export function tickIndexes(count: number): number[] {
    const indexes: number[] = [];
    for (let index = 0; index < count; index += 2) indexes.push(index);
    const last = count - 1;
    // An odd last index sits right after a named week: name the newest week instead of its neighbour.
    if (count > 1 && last % 2 === 1) indexes[indexes.length - 1] = last;
    return indexes;
}

/** The week under a pointer at `x` (chart coordinates); null when the pointer is clear of the plot. */
export function weekAt(layout: ChartLayout, x: number): number | null {
    const count = layout.xs.length;
    const first = layout.xs[0];
    if (first === undefined || x < layout.left - EDGE || x > layout.right + EDGE) return null;
    return Math.min(count - 1, Math.max(0, Math.round((x - first) / layout.band)));
}

const n = (value: number) => String(round2(value));

/** A bar from the zero line up to `y`, with its two top corners rounded. */
export function barPath(x: number, y: number, width: number, bottom: number): string {
    const r = Math.min(3, width / 2, bottom - y);
    return `M${n(x)},${n(y + r)}Q${n(x)},${n(y)},${n(x + r)},${n(y)}L${n(x + width - r)},${n(y)}Q${n(x + width)},${n(y)},${n(x + width)},${n(y + r)}L${n(x + width)},${n(bottom)}L${n(x)},${n(bottom)}Z`;
}

type Point = readonly [number, number];

/**
 * A smooth line through the points that never overshoots a value (monotone cubic, the curve
 * the charts have always used). Points must run left to right.
 */
export function smoothPath(points: Point[]): string {
    const first = points[0];
    if (!first) return '';
    let path = `M${n(first[0])},${n(first[1])}`;
    if (points.length === 2) return `${path}L${n(points[1]![0])},${n(points[1]![1])}`;
    const slope = (a: Point, b: Point) => (b[1] - a[1]) / (b[0] - a[0]);
    const tangents = points.map((point, index) => {
        const before = points[index - 1];
        const after = points[index + 1];
        if (!before || !after) return 0;
        const s0 = slope(before, point);
        const s1 = slope(point, after);
        const h0 = point[0] - before[0];
        const h1 = after[0] - point[0];
        const p = (s0 * h1 + s1 * h0) / (h0 + h1);
        return (Math.sign(s0) + Math.sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
    });
    const last = points.length - 1;
    if (last >= 1) {
        tangents[0] = (3 * slope(points[0]!, points[1]!) - tangents[1]!) / 2;
        tangents[last] = (3 * slope(points[last - 1]!, points[last]!) - tangents[last - 1]!) / 2;
    }
    for (let index = 0; index < last; index += 1) {
        const [x0, y0] = points[index]!;
        const [x1, y1] = points[index + 1]!;
        const dx = (x1 - x0) / 3;
        path += `C${n(x0 + dx)},${n(y0 + dx * tangents[index]!)},${n(x1 - dx)},${n(y1 - dx * tangents[index + 1]!)},${n(x1)},${n(y1)}`;
    }
    return path;
}
