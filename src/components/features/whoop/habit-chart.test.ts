import { describe, expect, it } from 'vitest';
import { barPath, chartLayout, smoothPath, tickIndexes, weekAt } from './habit-chart';
import { HABITS, type HabitKey } from './habit-stats';

const habit = (key: HabitKey) => HABITS.find(h => h.key === key)!;

describe('the weeks the x axis names', () => {
    it('names every second week and ends on the newest', () => {
        expect(tickIndexes(5)).toEqual([0, 2, 4]);
        expect(tickIndexes(7)).toEqual([0, 2, 4, 6]);
    });

    it('names the newest week instead of the one right before it', () => {
        expect(tickIndexes(4)).toEqual([0, 3]);
        expect(tickIndexes(6)).toEqual([0, 2, 5]);
        expect(tickIndexes(44).slice(-3)).toEqual([38, 40, 43]);
        expect(tickIndexes(44)).toHaveLength(22);
    });

    it('handles one week, two weeks and none', () => {
        expect(tickIndexes(0)).toEqual([]);
        expect(tickIndexes(1)).toEqual([0]);
        expect(tickIndexes(2)).toEqual([1]);
    });

    it('always starts in range, stays in order and ends on the newest week', () => {
        for (let count = 3; count <= 60; count += 1) {
            const ticks = tickIndexes(count);
            expect(ticks[0]).toBe(0);
            expect(ticks[ticks.length - 1]).toBe(count - 1);
            expect(ticks.every((tick, i) => i === 0 || tick - ticks[i - 1]! >= 2)).toBe(true);
        }
    });
});

describe('chart layout', () => {
    it('gives a spread chart a 160 plot and a count chart a 210 plot, each with room for the week labels', () => {
        expect(chartLayout(habit('sleep'), [30])).toMatchObject({ top: 5, bottom: 165, height: 224 });
        expect(chartLayout(habit('training'), [3])).toMatchObject({ top: 5, bottom: 215, height: 274 });
    });

    it('puts the usual ceiling at the top of the plot', () => {
        const sleep = chartLayout(habit('sleep'), [60]);
        expect(sleep.y(0)).toBe(165);
        expect(sleep.y(60)).toBe(85);
        expect(sleep.y(120)).toBe(5);
        expect(chartLayout(habit('meditation'), [1]).y(1)).toBe(201);
    });

    it('raises the top to the largest value when a week is above the usual ceiling', () => {
        const workout = chartLayout(habit('workout'), [90, 240, null]);
        expect(workout.y(240)).toBe(5);
        expect(workout.y(120)).toBe(85);
        expect(workout.yTicks).toEqual([0, 60, 120, 180]);
    });

    it('centres each bar in an equal band between x 80 and 1040', () => {
        const layout = chartLayout(habit('wake'), [10, 20, 30, 40]);
        expect(layout.band).toBe(240);
        expect(layout.xs).toEqual([200, 440, 680, 920]);
    });

    it('never draws a bar wider than 40, however few the weeks', () => {
        expect(chartLayout(habit('wake'), [10]).barWidth).toBe(40);
        expect(chartLayout(habit('wake'), Array(48).fill(10)).barWidth).toBe(16);
    });

    it('runs a line from the left edge of the plot to the right edge', () => {
        expect(chartLayout(habit('training'), [1, 2, 3, 4, 5]).xs).toEqual([80, 320, 560, 800, 1040]);
    });

    it('keeps every position to two decimals', () => {
        // 44 weeks: the points are 960 / 43 = 22.3255... apart, and one training day is 210 / 7 = 30 high.
        const layout = chartLayout(habit('training'), Array(44).fill(1));
        expect(layout.xs.slice(0, 3)).toEqual([80, 102.33, 124.65]);
        expect(chartLayout(habit('sleep'), [45]).y(40)).toBe(111.67);
    });

    it('puts a lone point in the middle of the plot', () => {
        expect(chartLayout(habit('training'), [3]).xs).toEqual([560]);
        expect(chartLayout(habit('training'), []).xs).toEqual([]);
    });
});

describe('the week under the pointer', () => {
    const bars = chartLayout(habit('wake'), [10, 20, 30, 40]);
    const line = chartLayout(habit('training'), [1, 2, 3, 4, 5]);

    it('is the bar whose band holds the pointer', () => {
        expect(weekAt(bars, 81)).toBe(0);
        expect(weekAt(bars, 319)).toBe(0);
        expect(weekAt(bars, 321)).toBe(1);
        expect(weekAt(bars, 1039)).toBe(3);
    });

    it('is the nearest point of a line', () => {
        expect(weekAt(line, 199)).toBe(0);
        expect(weekAt(line, 201)).toBe(1);
        expect(weekAt(line, 1040)).toBe(4);
    });

    it('still reaches a point drawn on the edge of the plot', () => {
        expect(weekAt(line, 74)).toBe(0);
        expect(weekAt(line, 1046)).toBe(4);
    });

    it('is nothing clear of the plot or without weeks', () => {
        expect(weekAt(bars, 71)).toBeNull();
        expect(weekAt(bars, 1049)).toBeNull();
        expect(weekAt(chartLayout(habit('wake'), []), 500)).toBeNull();
    });
});

describe('drawn shapes', () => {
    it('rounds the two top corners of a bar', () => {
        expect(barPath(100, 50, 20, 165)).toBe('M100,53Q100,50,103,50L117,50Q120,50,120,53L120,165L100,165Z');
    });

    it('shrinks the corners of a bar shorter than the rounding', () => {
        expect(barPath(100, 164, 20, 165)).toBe('M100,165Q100,164,101,164L119,164Q120,164,120,165L120,165L100,165Z');
    });

    // Worked by hand for meditation counts 1, 7, 12 at x 80, 102.326, 124.651 (y = 215 - 14 per session):
    // slopes -3.7625 and -3.1354, middle tangent -3.4490, end tangents -3.9193 and -2.9786.
    it('draws a smooth line that passes through every point', () => {
        expect(smoothPath([[80, 201], [102.326, 117], [124.651, 47]])).toBe(
            'M80,201C87.44,171.83,94.88,142.67,102.33,117C109.77,91.33,117.21,69.17,124.65,47',
        );
    });

    it('does not overshoot a flat run next to a jump', () => {
        // The y of each control point between two equal values stays on that value.
        expect(smoothPath([[0, 10], [30, 10], [60, 10], [90, 100]])).toContain('C10,10,20,10,30,10C40,10,50,10,60,10');
    });

    it('draws a point, a straight segment, or nothing', () => {
        expect(smoothPath([])).toBe('');
        expect(smoothPath([[80, 201]])).toBe('M80,201');
        expect(smoothPath([[80, 201], [1040, 47]])).toBe('M80,201L1040,47');
    });
});
