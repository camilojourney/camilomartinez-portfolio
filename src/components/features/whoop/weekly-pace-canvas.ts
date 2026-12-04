import { weekYear, type NextWeekRange, type PaceWeek } from './weekly-pace';

/**
 * Draws Weekly Average Strain vs. Recent Pace on a canvas: the recent range as a band, its average
 * as a curve, one mark per week, and next week's suggested range in its own slot.
 * Colors are read from the design tokens at draw time, so a theme change only needs a redraw.
 */

export interface PaceChartView {
    /** Every recorded week: the vertical scale and the year labels are the same in every view. */
    all: readonly PaceWeek[];
    /** The weeks in view. */
    weeks: readonly PaceWeek[];
    /** Shown only when the view ends at the latest week. */
    next: NextWeekRange | null;
    /** Index into `weeks`; `weeks.length` selects next week's slot. */
    selected: number;
    showReference: boolean;
    /** Width of the scrolling viewport and how far it is scrolled. */
    viewport: number;
    scrollLeft: number;
    /** True when all recorded weeks are in view (the chart then needs more room on a phone). */
    wide: boolean;
}

export interface PaceGeometry {
    left: number;
    step: number;
    /** Selectable slots: the weeks, plus one when next week is shown. */
    slots: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const REFERENCE = 12;
const LEFT = 40, RIGHT = 18, TOP = 16, BOTTOM = 44;
const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);

type Point = [x: number, y: number];
type Segment = [Point, Point, Point, Point];

interface Palette {
    tok: (name: string, alpha?: number) => string;
    ink: string; muted: string; line: string; strong: string; surface: string; warn: string; accent: string; live: string;
}

interface Frame {
    ctx: CanvasRenderingContext2D;
    c: Palette;
    view: PaceChartView;
    width: number;
    height: number;
    plotW: number;
    plotH: number;
    step: number;
    nextW: number;
    lo: number;
    hi: number;
    /** How far the chart is scrolled: the scale and the year stay pinned at this offset. */
    pin: number;
    /** Mark radius. */
    r: number;
    x: (index: number) => number;
    y: (value: number) => number;
}

function palette(): Palette {
    const styles = getComputedStyle(document.documentElement);
    const tok = (name: string, alpha?: number) => `rgb(${styles.getPropertyValue('--' + name).trim()}${alpha === undefined ? '' : ' / ' + alpha})`;
    return { tok, ink: tok('ink'), muted: tok('muted'), line: tok('line'), strong: tok('line-strong'), surface: tok('surface'), warn: tok('warn'), accent: tok('accent'), live: tok('live') };
}

export function monoFont(weight = 400, step: 'chart' | 'caption' = 'chart'): string {
    const styles = getComputedStyle(document.documentElement);
    const size = styles.getPropertyValue(`--type-${step}`).trim();
    const family = styles.getPropertyValue('--font-geist-mono').trim();
    return `${weight} ${size} ${family ? family + ', ' : ''}ui-monospace, SFMono-Regular, Menlo, monospace`;
}

/** Sizes the canvas for the screen's pixel density and returns a cleared context in CSS pixels. */
function sizedContext(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D | null {
    const ratio = window.devicePixelRatio || 1;
    canvas.style.height = height + 'px';
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return ctx;
}

/** One vertical scale for every view, so a year zoom never rescales the story. */
function scaleBounds(view: PaceChartView): [number, number] {
    const values: number[] = [];
    for (const week of view.all) {
        if (week.mean !== null) values.push(week.mean);
        if (week.band) values.push(week.band.min, week.band.max);
    }
    if (view.showReference) values.push(REFERENCE);
    const lo = Math.max(0, Math.floor((Math.min(...values) - 0.5) / 4) * 4);
    return [lo, Math.max(lo + 4, Math.ceil((Math.max(...values) + 0.5) / 4) * 4)];
}

function drawGrid({ ctx, c, width, lo, hi, y }: Frame) {
    ctx.lineWidth = 1;
    for (let value = lo; value <= hi; value += 4) {
        const gy = Math.round(y(value)) + 0.5;
        ctx.strokeStyle = value === lo ? c.strong : c.line;
        ctx.beginPath(); ctx.moveTo(LEFT, gy); ctx.lineTo(width - RIGHT, gy); ctx.stroke();
    }
}

function drawYearStart(frame: Frame, index: number, year: number) {
    const { ctx, c, step, plotH, height, pin } = frame;
    if (index > 0) {
        const bx = Math.round(LEFT + index * step) + 0.5;
        ctx.strokeStyle = c.strong;
        ctx.setLineDash([2, 3]);
        ctx.beginPath(); ctx.moveTo(bx, TOP); ctx.lineTo(bx, TOP + plotH); ctx.stroke();
        ctx.setLineDash([]);
    }
    const yearX = LEFT + index * step + (index > 0 ? 4 : 0);
    if (pin && yearX <= pin + LEFT + 40) return;
    ctx.fillStyle = c.ink;
    ctx.font = monoFont(600);
    ctx.textAlign = 'left';
    ctx.fillText(String(year), yearX, height - 8);
    ctx.textAlign = 'center';
}

/** Month and year labels; a hairline marks each new year. */
function drawTimeAxis(frame: Frame) {
    const { ctx, c, view, plotW, plotH, pin, x } = frame;
    const weeks = view.weeks;
    const monthSpace = plotW / Math.max(1, weeks.length / 4.35);
    const every = monthSpace >= 34 ? 1 : monthSpace >= 17 ? 2 : 3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    let prevMonth = -1, prevYear = -1;
    weeks.forEach((week, index) => {
        const month = new Date(utc(week.start)).getUTCMonth();
        const year = weekYear(view.all, week);
        if (year !== prevYear) {
            drawYearStart(frame, index, year);
            prevYear = year;
        }
        if (month === prevMonth) return;
        // The opening month is labeled only when at least two of its weeks are on the chart.
        const following = weeks[index + 1];
        const roomy = prevMonth !== -1 || (following !== undefined && new Date(utc(following.start)).getUTCMonth() === month);
        if (roomy && month % every === 0 && (!pin || x(index) - 13 > pin + LEFT)) {
            ctx.fillStyle = c.muted;
            ctx.font = monoFont();
            ctx.fillText(MONTHS[month]!, x(index), TOP + plotH + 18);
        }
        prevMonth = month;
    });
}

/** Monotone cubic segments through the points: smooth, and never overshooting a week's value. */
function monotoneSegments(pts: Point[]): Segment[] {
    const slope = (a: number, b: number) => (pts[b]![1] - pts[a]![1]) / (pts[b]![0] - pts[a]![0]);
    const tangents = pts.map((_, i) => {
        if (i === 0) return pts.length > 1 ? slope(0, 1) : 0;
        if (i === pts.length - 1) return slope(i - 1, i);
        const s0 = slope(i - 1, i), s1 = slope(i, i + 1);
        const h0 = pts[i]![0] - pts[i - 1]![0], h1 = pts[i + 1]![0] - pts[i]![0];
        return s0 * s1 <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / s0 + (h1 + 2 * h0) / s1);
    });
    return pts.slice(0, -1).map((start, i) => {
        const end = pts[i + 1]!;
        const h = (end[0] - start[0]) / 3;
        return [start, [start[0] + h, start[1] + tangents[i]! * h], [end[0] - h, end[1] - tangents[i + 1]! * h], end];
    });
}

interface Run {
    start: number;
    end: number;
}

/** Stretches of consecutive weeks that have a recent range. */
function bandRuns(weeks: readonly PaceWeek[]): Run[] {
    const runs: Run[] = [];
    weeks.forEach((week, index) => {
        if (!week.band) return;
        const run = runs[runs.length - 1];
        if (run && run.end === index - 1) run.end = index;
        else runs.push({ start: index, end: index });
    });
    return runs;
}

function runPoints(frame: Frame, run: Run, key: 'min' | 'max' | 'avg'): Point[] {
    const { view, step, x, y } = frame;
    const value = (index: number) => y(view.weeks[index]!.band![key]);
    const pts: Point[] = [[LEFT + run.start * step, value(run.start)]];
    for (let index = run.start; index <= run.end; index++) pts.push([x(index), value(index)]);
    pts.push([LEFT + (run.end + 1) * step, value(run.end)]);
    return pts;
}

function bandPath(frame: Frame, run: Run): Path2D {
    const upper = monotoneSegments(runPoints(frame, run, 'max'));
    const lower = monotoneSegments(runPoints(frame, run, 'min'));
    const band = new Path2D();
    band.moveTo(upper[0]![0][0], upper[0]![0][1]);
    for (const s of upper) band.bezierCurveTo(s[1][0], s[1][1], s[2][0], s[2][1], s[3][0], s[3][1]);
    const last = lower[lower.length - 1]!;
    band.lineTo(last[3][0], last[3][1]);
    for (let i = lower.length - 1; i >= 0; i--) {
        const s = lower[i]!;
        band.bezierCurveTo(s[2][0], s[2][1], s[1][0], s[1][1], s[0][0], s[0][1]);
    }
    band.closePath();
    return band;
}

/** A lighter tint over weeks where the range is carried across a gap, feathered so the band never looks cut. */
function tintCarriedWeeks(frame: Frame, run: Run, band: Path2D) {
    const { ctx, c, view, step, plotH } = frame;
    const carried = (index: number) => view.weeks[index]!.band!.carried;
    for (let index = run.start; index <= run.end; index++) {
        if (!carried(index)) continue;
        let end = index;
        while (end < run.end && carried(end + 1)) end++;
        const x0 = LEFT + index * step, x1 = LEFT + (end + 1) * step, feather = step * 0.6;
        const span = x1 - x0 + feather * 2;
        const fade = ctx.createLinearGradient(x0 - feather, 0, x1 + feather, 0);
        fade.addColorStop(0, c.tok('surface', 0));
        fade.addColorStop((feather * 1.6) / span, c.tok('surface', 0.48));
        fade.addColorStop(1 - (feather * 1.6) / span, c.tok('surface', 0.48));
        fade.addColorStop(1, c.tok('surface', 0));
        ctx.save();
        ctx.beginPath(); ctx.rect(x0 - feather, TOP, span, plotH); ctx.clip();
        ctx.fillStyle = fade;
        ctx.fill(band);
        ctx.restore();
        index = end;
    }
}

/**
 * The average as a flowing curve (cubic B-spline over the weekly averages): it follows the same
 * values without kinks or flat steps. Exact weekly figures are in the readout.
 */
function drawAverage(frame: Frame, run: Run) {
    const { ctx, c } = frame;
    const p = runPoints(frame, run, 'avg');
    const at = (i: number) => p[Math.min(p.length - 1, Math.max(0, i))]!;
    const knot = (i: number): Point => [(at(i - 1)[0] + 4 * at(i)[0] + at(i + 1)[0]) / 6, (at(i - 1)[1] + 4 * at(i)[1] + at(i + 1)[1]) / 6];
    ctx.beginPath();
    ctx.moveTo(p[0]![0], p[0]![1]);
    ctx.lineTo(knot(0)[0], knot(0)[1]);
    for (let i = 0; i < p.length - 1; i++) {
        const a = at(i), b = at(i + 1), k = knot(i + 1);
        ctx.bezierCurveTo((2 * a[0] + b[0]) / 3, (2 * a[1] + b[1]) / 3, (a[0] + 2 * b[0]) / 3, (a[1] + 2 * b[1]) / 3, k[0], k[1]);
    }
    ctx.lineTo(p[p.length - 1]![0], p[p.length - 1]![1]);
    ctx.strokeStyle = c.live;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
}

function drawRecentRange(frame: Frame) {
    for (const run of bandRuns(frame.view.weeks)) {
        const band = bandPath(frame, run);
        frame.ctx.fillStyle = frame.c.tok('live', 0.2);
        frame.ctx.fill(band);
        tintCarriedWeeks(frame, run, band);
        drawAverage(frame, run);
    }
}

/** Next week's suggested range: a dashed box in its own slot right after the latest week. */
function drawNextWeek(frame: Frame) {
    const { ctx, c, view, step, nextW, y } = frame;
    const next = view.next;
    if (!next) return;
    const count = view.weeks.length;
    const bx = LEFT + count * step + 5, yTop = y(next.max), yBottom = y(next.min);
    ctx.beginPath(); ctx.roundRect(bx, yTop, nextW, Math.max(3, yBottom - yTop), 3);
    ctx.fillStyle = c.tok('live', 0.1); ctx.fill();
    ctx.strokeStyle = view.selected === count ? c.accent : c.live;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = c.live;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx + 3, y(next.avg)); ctx.lineTo(bx + nextW - 3, y(next.avg)); ctx.stroke();
    ctx.fillStyle = c.live;
    ctx.font = monoFont(700);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Next', bx + nextW, yTop - 6);
}

const referenceInRange = ({ view, lo, hi }: Frame) => view.showReference && REFERENCE >= lo && REFERENCE <= hi;

function drawReferenceLine(frame: Frame) {
    if (!referenceInRange(frame)) return;
    const { ctx, c, width, y } = frame;
    const ry = Math.round(y(REFERENCE));
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 5]);
    ctx.beginPath(); ctx.moveTo(LEFT, ry); ctx.lineTo(width - RIGHT, ry); ctx.stroke();
    ctx.setLineDash([]);
}

/** Where a week's mark sits; none for a gap week without an estimate (it gets an axis notch). */
function markHeight(frame: Frame, week: PaceWeek): number | null {
    if (week.kind !== 'gap') return frame.y(week.mean!);
    return week.estimate === null ? null : frame.y(week.estimate);
}

function drawGapWeek(frame: Frame, week: PaceWeek, cx: number) {
    const { ctx, c, plotH, r } = frame;
    const cy = markHeight(frame, week);
    if (cy === null) {
        // No estimate possible (not enough recent weeks): an axis notch, never a zero.
        const base = TOP + plotH;
        ctx.strokeStyle = c.strong;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx, base - 5); ctx.lineTo(cx, base + 5); ctx.stroke();
        return;
    }
    // Hollow diamond: an estimate, never a measured week.
    const d = r + 1.4;
    ctx.beginPath(); ctx.moveTo(cx, cy - d); ctx.lineTo(cx + d, cy); ctx.lineTo(cx, cy + d); ctx.lineTo(cx - d, cy); ctx.closePath();
    ctx.fillStyle = c.surface; ctx.fill();
    ctx.strokeStyle = c.muted; ctx.lineWidth = 1.4; ctx.stroke();
}

function drawMeasuredWeek(frame: Frame, week: PaceWeek, cx: number) {
    const { ctx, c, r, y } = frame;
    const cy = y(week.mean!);
    if (week.kind === 'partial') {
        ctx.beginPath(); ctx.arc(cx, cy, r - 0.4, 0, Math.PI * 2);
        ctx.fillStyle = c.surface; ctx.fill();
        ctx.strokeStyle = c.ink; ctx.lineWidth = 1.5; ctx.stroke();
        return;
    }
    if (week.status === 'above') {
        ctx.beginPath(); ctx.arc(cx, cy, r + 3.4, 0, Math.PI * 2);
        ctx.fillStyle = c.tok('warn', 0.18); ctx.fill();
        ctx.strokeStyle = c.warn; ctx.lineWidth = 1.75; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = c.ink; ctx.fill();
    ctx.strokeStyle = c.surface; ctx.lineWidth = 1.25; ctx.stroke();
}

function drawWeeks(frame: Frame) {
    const { ctx, c, view, plotH, r, x } = frame;
    const chosen = view.weeks[view.selected];
    if (chosen) {
        const sx = Math.round(x(view.selected)) + 0.5;
        ctx.strokeStyle = c.tok('accent', 0.55);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(sx, TOP); ctx.lineTo(sx, TOP + plotH + 5); ctx.stroke();
    }
    view.weeks.forEach((week, index) => {
        if (week.kind === 'gap') drawGapWeek(frame, week, x(index));
        else drawMeasuredWeek(frame, week, x(index));
    });
    if (!chosen) return;
    const sy = markHeight(frame, chosen) ?? TOP + plotH;
    ctx.beginPath(); ctx.arc(x(view.selected), sy, r + (chosen.status === 'above' ? 6.4 : 4), 0, Math.PI * 2);
    ctx.strokeStyle = c.accent; ctx.lineWidth = 1.5; ctx.stroke();
}

/** The label sits on top of everything, at the spot along the line that covers the fewest marks. */
function drawReferenceLabel(frame: Frame) {
    if (!referenceInRange(frame)) return;
    const { ctx, c, view, width, plotH, x, y } = frame;
    const text = '12 \u00b7 personal reference';
    ctx.font = monoFont(700);
    const tw = ctx.measureText(text).width + 14, th = 20;
    const ry = Math.round(y(REFERENCE));
    const marks = view.weeks.flatMap((week, index): Point[] => {
        const height = markHeight(frame, week);
        return height === null ? [] : [[x(index), height]];
    });
    let best: { bx: number; by: number; hits: number } | null = null;
    for (let bx = width - RIGHT - tw; bx >= LEFT + 4 && best?.hits !== 0; bx -= 12) {
        for (const by of [ry - th - 5, ry + 5]) {
            if (by < TOP - 6 || by + th > TOP + plotH) continue;
            const hits = marks.filter(m => m[0] > bx - 9 && m[0] < bx + tw + 9 && m[1] > by - 9 && m[1] < by + th + 9).length;
            if (!best || hits < best.hits) best = { bx, by, hits };
        }
    }
    if (!best) return;
    ctx.fillStyle = c.accent;
    ctx.beginPath(); ctx.roundRect(best.bx, best.by, tw, th, 4); ctx.fill();
    ctx.fillStyle = c.tok('accent-ink');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, best.bx + tw / 2, best.by + th / 2 + 0.5);
}

/** On a narrow chart that scrolls sideways, the strain scale and the current year stay pinned to the left edge. */
function drawPinnedScale(frame: Frame) {
    const { ctx, c, view, height, step, lo, hi, pin, y } = frame;
    if (pin > 0) {
        ctx.fillStyle = c.surface;
        ctx.fillRect(pin, 0, LEFT - 2, height);
        const edge = view.weeks[Math.min(view.weeks.length - 1, Math.floor(pin / step))]!;
        ctx.fillStyle = c.ink;
        ctx.font = monoFont(600);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(String(weekYear(view.all, edge)), pin + LEFT, height - 8);
    }
    ctx.font = monoFont();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillStyle = c.muted;
    for (let value = lo; value <= hi; value += 4) ctx.fillText(String(value), pin + LEFT - 8, Math.round(y(value)) + 0.5);
}

/** Draws the chart and returns where its slots are, for pointer and keyboard selection. */
export function drawWeeklyPace(canvas: HTMLCanvasElement, view: PaceChartView): PaceGeometry | null {
    const narrow = view.viewport < 680;
    const width = Math.max(view.viewport, narrow ? (view.wide ? 860 : 600) : 0);
    canvas.style.width = width + 'px';
    const height = narrow ? 244 : 264;
    const ctx = sizedContext(canvas, width, height);
    const count = view.weeks.length;
    if (!ctx || !count) return null;
    const plotW = width - LEFT - RIGHT;
    const plotH = height - TOP - BOTTOM;
    const nextW = view.next ? Math.min(22, Math.max(14, plotW / (count + 1))) : 0;
    const step = (plotW - (view.next ? nextW + 6 : 0)) / count;
    const [lo, hi] = scaleBounds(view);
    const frame: Frame = {
        ctx, c: palette(), view, width, height, plotW, plotH, step, nextW, lo, hi,
        pin: Math.min(view.scrollLeft, Math.max(0, width - view.viewport)),
        r: step >= 10 ? 4.2 : step >= 7.5 ? 3.4 : 2.8,
        x: index => LEFT + (index + 0.5) * step,
        y: value => TOP + plotH - ((value - lo) / (hi - lo)) * plotH,
    };
    // Back to front: the band never hides a mark, and the pinned scale covers whatever scrolls under it.
    drawGrid(frame);
    drawTimeAxis(frame);
    drawRecentRange(frame);
    drawNextWeek(frame);
    drawReferenceLine(frame);
    drawWeeks(frame);
    drawReferenceLabel(frame);
    drawPinnedScale(frame);
    return { left: LEFT, step, slots: count + (view.next ? 1 : 0) };
}
