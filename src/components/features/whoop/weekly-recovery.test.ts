import { describe, expect, it } from 'vitest';
import { comparisonSeries, dailyMeans, validRecovery, validStrain } from './weekly-recovery';

type Row = readonly [date: string, value: number];
const weekly = (strain: Row[], recovery: Row[]) => comparisonSeries(dailyMeans(strain, validStrain), dailyMeans(recovery, validRecovery)).week;

describe('weekly recovery', () => {
    it('keeps partial weeks, includes early records and applies the literal score exclusions', () => {
        const dates = ['2024-12-29', '2024-12-30', '2024-12-31', '2025-01-01', '2025-01-02', '2025-01-03'];
        const strains = dates.map((date, i) => [date, [4, 8, 21, 0, 21, 4][i]!] as const);
        const recovery = dates.map((date, i) => [date, [80, 4, 5, 90, 0, 64][i]!] as const);
        const expected = [
            { week: '2024-12-23', days: 1, strainSum: 4, value: 80 },
            { week: '2024-12-30', days: 2, strainSum: 12, value: 34 },
        ];
        expect(weekly(strains, recovery)).toEqual(expected);
        expect(weekly(strains.reverse(), recovery.reverse())).toEqual(expected);
    });

    it('does not borrow strain from the prior cycle, fill a missing date or plot a missing week', () => {
        expect(weekly([['2026-11-08', 9]], [['2026-11-09', 70]])).toEqual([]);
    });

    it('gives a day with two readings one weight, at their mean', () => {
        expect(weekly([['2025-01-06', 3], ['2025-01-06', 5], ['2025-01-07', 6]], [['2025-01-06', 39], ['2025-01-06', 41], ['2025-01-07', 50]]))
            .toEqual([{ week: '2025-01-06', days: 2, strainSum: 10, value: 45 }]);
    });
});
