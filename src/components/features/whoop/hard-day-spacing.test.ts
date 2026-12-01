import { describe, expect, it } from 'vitest';
import { axisScale, hardDaySequences, hardDaySpacing, type SpacingNight } from './hard-day-spacing';

const HOUR = 3600, DAY = 24 * HOUR;
const date = (index: number) => new Date(Date.UTC(2025, 0, 1 + index)).toISOString().slice(0, 10);

/** One night per day: asleep 23:00-07:00, with the cycle running from that sleep to the next one. */
function night(index: number, strain: number, readings: Partial<SpacingNight> = {}): SpacingNight {
    const bedAt = Date.UTC(2025, 0, 1 + index) / 1000 - HOUR;
    return { date: date(index), bedAt, cycleStartAt: bedAt, cycleEndAt: bedAt + DAY, strain, recovery: 60, hrv: 60, pulse: 50, ...readings };
}

/**
 * 28 ordinary days, each a little lighter than the one before: none of them is ever in the top quarter
 * of the days before it, so only the days a test adds can be hard. An ordinary day after them is easy.
 */
const ordinary = (count: number) => Array.from({ length: count }, (_, index) => night(index, 12 - 0.05 * index));
const ORDINARY = 10;
const history = (after: Array<[strain: number, readings?: Partial<SpacingNight>]>) => [
    ...ordinary(28),
    ...after.map(([strain, readings], offset) => night(28 + offset, strain, readings)),
];

describe('hard-day sequences', () => {
    it('reads the morning after a hard day followed by an easy or another hard day', () => {
        const sequences = hardDaySequences(history([
            [18, { hrv: 61, pulse: 49 }], [4, { hrv: 55, pulse: 52 }], [ORDINARY, { hrv: 66, pulse: 48 }],
            [19, { hrv: 62 }], [19, { hrv: 54 }], [ORDINARY, { hrv: 47, pulse: null }],
        ]));
        expect(sequences).toEqual([
            { wakeDate: date(30), second: 'easy', strain: [18, 4], hrvMs: [61, 55, 66], restingBpm: [49, 52, 48] },
            { wakeDate: date(33), second: 'hard', strain: [19, 19], hrvMs: [62, 54, 47], restingBpm: [50, 50, null] },
        ]);
    });

    it('ignores a first day that was not hard and a second day that was neither hard nor easy', () => {
        expect(hardDaySequences(history([[ORDINARY], [18], [ORDINARY]]))).toEqual([]);
        // 11.3 sits in the middle half of the 28 days before it.
        expect(hardDaySequences(history([[18], [11.3], [ORDINARY]]))).toEqual([]);
    });

    it('never lets two sequences share a morning', () => {
        // Five hard days in a row: days 1-2 are read on morning 3, so the next pair can only be days 4-5.
        const sequences = hardDaySequences(history([[18], [18], [18], [18], [18], [ORDINARY]]));
        expect(sequences.map(sequence => sequence.wakeDate)).toEqual([date(30), date(33)]);
    });

    it('needs fourteen days of history, a cycle that ends before the next sleep, and an unambiguous night', () => {
        const short = [...ordinary(13), night(13, 18), night(14, 4), night(15, ORDINARY)];
        expect(hardDaySequences(short)).toEqual([]);
        const overlapping = history([[18], [4, { cycleEndAt: Date.UTC(2025, 0, 31) / 1000 }], [ORDINARY]]);
        expect(hardDaySequences(overlapping)).toEqual([]);
        const twoSleeps = [...history([[18], [4], [ORDINARY]]), night(29, 4)];
        expect(hardDaySequences(twoSleeps)).toEqual([]);
        expect(hardDaySequences(history([[18], [4, { hrv: null }], [ORDINARY]]))).toEqual([]);
    });

    it('summarises both groups at each stage, and needs both groups to compare', () => {
        const spacing = hardDaySpacing(history([
            [18, { hrv: 60 }], [4, { hrv: 56 }], [ORDINARY, { hrv: 70 }],
            [19, { hrv: 62 }], [19, { hrv: 54 }], [ORDINARY, { hrv: 44 }],
            [19, { hrv: 64 }], [19, { hrv: 50 }], [ORDINARY, { hrv: 48 }],
        ]))!;
        expect(spacing.easy.sequences).toHaveLength(1);
        expect(spacing.easy.hrvMs.map(stage => stage.mean)).toEqual([60, 56, 70]);
        expect(spacing.hard.hrvMs.map(stage => stage.mean)).toEqual([63, 52, 46]);
        // Two values two apart: standard error 1, so the 95% half-width is 1.96.
        expect(spacing.hard.hrvMs[0].half).toBeCloseTo(1.96);
        expect(spacing.easy.hrvMs[0].half).toBe(0);
        expect(hardDaySpacing(history([[18], [4], [ORDINARY]]))).toBeNull();
    });
});

describe('axis scale', () => {
    it('rounds outward to about four even steps', () => {
        expect(axisScale([37, 94])).toEqual({ min: 30, max: 100, ticks: [30, 40, 50, 60, 70, 80, 90, 100] });
        expect(axisScale([41, 58])).toEqual({ min: 40, max: 60, ticks: [40, 45, 50, 55, 60] });
        expect(axisScale([50, 50])).toEqual({ min: 49, max: 51, ticks: [49, 49.5, 50, 50.5, 51] });
    });
});
