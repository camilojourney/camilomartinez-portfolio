import { describe, expect, it } from 'vitest';
import { blockShuffleTest, intervalHalfWidth, linearFit, meanAndSe, quantile } from './fitness-stats';

const line = (xs: number[], value: (x: number, index: number) => number) => xs.map((x, index) => ({ x, value: value(x, index) }));

describe('linear fit', () => {
    it('recovers the slope, the intercept and a perfect correlation of either sign', () => {
        const up = linearFit(line([1, 2, 3, 4], x => 3 + 2 * x))!;
        expect(up.slope).toBeCloseTo(2);
        expect(up.intercept).toBeCloseTo(3);
        expect(up.r).toBeCloseTo(1);
        expect(linearFit(line([1, 2, 3, 4], x => 10 - x))!.r).toBeCloseTo(-1);
    });

    it('matches a correlation worked by hand', () => {
        // x deviations -1.5,-0.5,0.5,1.5; y deviations -1,1,-1,1: r = 2 / sqrt(5 * 4)
        expect(linearFit(line([1, 2, 3, 4], (_, index) => index % 2 ? 3 : 1))!.r).toBeCloseTo(2 / Math.sqrt(20));
    });

    it('gives no fit for one point or when either side does not vary', () => {
        expect(linearFit([{ x: 1, value: 2 }])).toBeNull();
        expect(linearFit(line([1, 2, 3], () => 5))).toBeNull();
        expect(linearFit(line([4, 4, 4], x => x))).toBeNull();
    });
});

describe('block shuffle test', () => {
    const days = Array.from({ length: 70 }, (_, index) => index);

    it('needs eight whole blocks and tests whole blocks only', () => {
        expect(blockShuffleTest(line(days.slice(0, 55), x => x), 7)).toBeNull();
        expect(blockShuffleTest(line(days.slice(0, 59), x => Math.sin(x)), 7)!.tested).toBe(56);
    });

    it('finds a strong link rare under shuffling and a repeating week not at all, with the same answer every run', () => {
        // The outcome follows strain exactly, and strain changes within every week.
        const linked = line(days.map(day => (day * 37) % 21), x => 100 - 3 * x);
        expect(blockShuffleTest(linked, 7)!.p).toBeLessThan(0.01);
        expect(blockShuffleTest(linked, 7)).toEqual(blockShuffleTest(linked, 7));
        // An outcome that only repeats the same week cannot be told apart by moving weeks around.
        const weekly = line(days.map(day => (day * 37) % 21), (_, index) => [3, 9, 4, 8, 5, 7, 6][index % 7]!);
        expect(blockShuffleTest(weekly, 7)!.p).toBe(1);
    });
});

describe('group summaries', () => {
    it('gives the mean, its standard error and the 95% half-width', () => {
        const stat = meanAndSe([2, 4, 4, 4, 5, 5, 7, 9]);
        expect(stat.mean).toBe(5);
        // Sample variance 32 / 7 over n = 8.
        expect(stat.se).toBeCloseTo(Math.sqrt(32 / 7 / 8));
        expect(intervalHalfWidth(stat)).toBeCloseTo(1.96 * stat.se);
        expect(meanAndSe([6])).toEqual({ n: 1, mean: 6, se: 0 });
        expect(meanAndSe([]).n).toBe(0);
    });

    it('interpolates quantiles between the sorted values', () => {
        expect(quantile([40, 10, 30, 20], 0.25)).toBe(17.5);
        expect(quantile([40, 10, 30, 20], 0.75)).toBe(32.5);
        expect(quantile([7], 0.75)).toBe(7);
    });
});
