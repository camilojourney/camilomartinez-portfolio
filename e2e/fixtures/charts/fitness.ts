import { hardDaySpacing, type SpacingNight } from '../../../src/components/features/whoop/hard-day-spacing';
import { analyzeOutcomes, outcomePoints, recoveryByStrainBand } from '../../../src/components/features/whoop/strain-outcomes';
import { weeklyPace, weeklyStrainHistory } from '../../../src/components/features/whoop/weekly-pace';
import { comparisonSeries } from '../../../src/components/features/whoop/weekly-recovery';

const dayFrom = (start: number, index: number) => new Date(start + index * 86_400_000).toISOString().slice(0, 10);

// Ten Monday weeks from Dec 1, 2025 to Feb 8, 2026, as [recorded days, strain on each]:
// three weeks to set a range, one above it, a gap, a partial, three steady weeks and a last one above the range.
const WEEKS: Array<[days: number, strain: number]> = [[7, 8], [7, 9], [7, 10], [7, 12], [1, 11], [4, 15], [7, 9], [7, 9], [7, 9], [7, 13]];
export const fixturePace = weeklyPace(weeklyStrainHistory(WEEKS.flatMap(([days, strain], week) =>
    Array.from({ length: days }, (_, day) => [dayFrom(Date.UTC(2025, 11, 1), week * 7 + day), strain] as const))));

// 140 days from Jan 6, 2025. Strain steps through 4-19; recovery falls 2.5 points for each point of strain,
// HRV follows it loosely, and sleep and REM only repeat by weekday.
const DAYS = Array.from({ length: 140 }, (_, index) => dayFrom(Date.UTC(2025, 0, 6), index));
const strain = new Map(DAYS.map((date, index) => [date, 4 + (index * 7) % 16]));
const outcome = (value: (strain: number, index: number) => number) =>
    comparisonSeries(strain, new Map(DAYS.map((date, index) => [date, value(strain.get(date)!, index)])));
const series = {
    recovery: outcome(level => 86 - 2.5 * level),
    hrv: outcome((level, index) => 80 - level + (index * 11) % 9),
    sleep: outcome((_, index) => 70 + index % 7),
    rem: outcome((_, index) => 90 + (index % 7) * 5),
};
export const fixtureOutcomes = analyzeOutcomes(series);
export const fixtureBands = recoveryByStrainBand(outcomePoints(series.recovery.day))!;

// 28 nights that each ease off a little, so none is hard against the days before it, then one hard day
// followed by an easy one and two pairs of hard days. HRV is given for the three mornings of each sequence.
const HOUR = 3600;
function night(index: number, level: number, hrv = 60): SpacingNight {
    const bedAt = Date.UTC(2025, 0, 1 + index) / 1000 - HOUR;
    return { date: dayFrom(Date.UTC(2025, 0, 1), index), bedAt, cycleStartAt: bedAt, cycleEndAt: bedAt + 24 * HOUR, strain: level, recovery: 60, hrv, pulse: 50 };
}
const AFTER: Array<[strain: number, hrv: number]> = [[18, 60], [4, 56], [10, 70], [19, 62], [19, 54], [10, 44], [19, 64], [19, 50], [10, 48]];
export const fixtureSpacing = hardDaySpacing([
    ...Array.from({ length: 28 }, (_, index) => night(index, 12 - 0.05 * index)),
    ...AFTER.map(([level, hrv], offset) => night(28 + offset, level, hrv)),
])!;
