/** Small statistics shared by the fitness dashboard charts. Pure functions over plain numbers. */

export interface XY {
    x: number;
    value: number;
}

export interface LinearFit {
    slope: number;
    intercept: number;
    /** Pearson correlation, clamped to [-1, 1]. */
    r: number;
}

export interface ShuffleTest {
    /** Share of shuffles at least as strong as the measured correlation, counting the measured one. */
    p: number;
    /** Points kept: whole blocks only. */
    tested: number;
}

export const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Least-squares line through the points; none when x or the outcome does not vary. */
export function linearFit(points: readonly XY[]): LinearFit | null {
    if (points.length < 2) return null;
    const mx = mean(points.map(p => p.x));
    const my = mean(points.map(p => p.value));
    let xx = 0, yy = 0, xy = 0;
    for (const p of points) {
        const dx = p.x - mx, dy = p.value - my;
        xx += dx * dx;
        yy += dy * dy;
        xy += dx * dy;
    }
    if (xx === 0 || yy === 0) return null;
    const slope = xy / xx;
    return { slope, intercept: my - slope * mx, r: Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy))) };
}

const SHUFFLES = 999;
const MIN_BLOCKS = 8;

/**
 * Fixed-block shuffle of the outcomes against strain: neighbouring points stay together, so a slow
 * drift in the outcome is not mistaken for a link with strain. The shuffle order is seeded, so the
 * same points always give the same p. Points must already be in time order.
 */
export function blockShuffleTest(points: readonly XY[], blockSize: number): ShuffleTest | null {
    const blocks = Math.floor(points.length / blockSize);
    if (blocks < MIN_BLOCKS) return null;
    const source = points.slice(0, blocks * blockSize);
    if (!linearFit(source)) return null;
    // Moving whole blocks keeps every value, so both means and both spreads stay as they are. Only how
    // strain and the outcome move together changes, and that alone ranks a shuffle against the measurement.
    const mx = mean(source.map(p => p.x)), my = mean(source.map(p => p.value));
    const dx = Float64Array.from(source, p => p.x - mx), dy = Float64Array.from(source, p => p.value - my);
    const order = new Int32Array(blocks);
    const together = () => {
        let sum = 0;
        for (let block = 0; block < blocks; block++) {
            const to = block * blockSize, from = order[block]! * blockSize;
            for (let k = 0; k < blockSize; k++) sum += dx[to + k]! * dy[from + k]!;
        }
        return Math.abs(sum);
    };
    const inOrder = () => { for (let i = 0; i < blocks; i++) order[i] = i; };
    inOrder();
    // The same allowance as 1e-12 on the correlation itself.
    const bar = together() - 1e-12 * Math.sqrt(dx.reduce((sum, d) => sum + d * d, 0) * dy.reduce((sum, d) => sum + d * d, 0));
    let seed = 73019;
    let tail = 0;
    for (let draw = 0; draw < SHUFFLES; draw++) {
        inOrder();
        for (let i = blocks - 1; i > 0; i--) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            const j = Math.floor(seed / 4294967296 * (i + 1));
            const swap = order[i]!;
            order[i] = order[j]!;
            order[j] = swap;
        }
        if (together() >= bar) tail++;
    }
    return { p: (tail + 1) / (SHUFFLES + 1), tested: source.length };
}

export interface MeanWithError {
    n: number;
    mean: number;
    /** Standard error of the mean; 0 for a single value. */
    se: number;
}

export function meanAndSe(values: readonly number[]): MeanWithError {
    const n = values.length;
    if (!n) return { n: 0, mean: NaN, se: NaN };
    const average = mean(values);
    if (n < 2) return { n, mean: average, se: 0 };
    const variance = values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (n - 1);
    return { n, mean: average, se: Math.sqrt(variance / n) };
}

/** Half-width of the 95% interval drawn around a group mean. */
export const intervalHalfWidth = (stat: MeanWithError) => 1.96 * stat.se;

/** Linear-interpolated quantile, p in [0, 1]. */
export function quantile(values: readonly number[], p: number): number {
    if (!values.length) return NaN;
    const sorted = [...values].sort((a, b) => a - b);
    const position = (sorted.length - 1) * p;
    const low = Math.floor(position);
    return sorted[low]! + (sorted[Math.ceil(position)]! - sorted[low]!) * (position - low);
}
