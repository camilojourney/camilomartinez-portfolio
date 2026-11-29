import { describe, expect, it } from 'vitest';
import { weeklyRecovery } from './weekly-recovery';

describe('weekly recovery', () => {
    it('keeps partial weeks, includes early records and applies the literal score exclusions', () => {
        const dates = ['2024-12-29', '2024-12-30', '2024-12-31', '2025-01-01', '2025-01-02', '2025-01-03'];
        const strains = dates.map((formatted_date, i) => ({ formatted_date, strain: [4, 8, 21, 0, 21, 4][i]! }));
        const recovery = dates.map((strain_date, i) => ({
            strain_date, strain: 19, recovery_score: [80, 4, 5, 90, 0, 64][i]!,
        }));
        const expected = [
            { week: '2024-12-23', days: 1, strainSum: 4, value: 80 },
            { week: '2024-12-30', days: 2, strainSum: 12, value: 34 },
        ];
        expect(weeklyRecovery(strains, recovery)).toEqual(expected);
        expect(weeklyRecovery(strains.reverse(), recovery.reverse())).toEqual(expected);
    });

    it('does not borrow strain from the prior cycle, fill a missing date or plot a missing week', () => {
        expect(weeklyRecovery([{ formatted_date: '2026-11-08', strain: 9 }], [
            { strain_date: '2026-11-09', strain: 9, recovery_score: 70 },
        ])).toEqual([]);
    });
});
