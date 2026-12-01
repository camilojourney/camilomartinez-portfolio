import { intervalHalfWidth, meanAndSe, quantile } from './fitness-stats';
import { validRecovery, validStrain } from './weekly-recovery';

/**
 * Hard-day spacing: after a hard day, how does the next morning compare when the following day
 * was easy and when it was hard again? A hard day is at or above the 75th percentile of the
 * prior 28 days, an easy day at or below the 25th.
 */

const DAY_MS = 86_400_000;
const HISTORY_DAYS = 28;
const MIN_HISTORY_DAYS = 14;

export interface SpacingNight {
    /** Local wake date of the main sleep. */
    date: string;
    /** Epoch seconds. */
    bedAt: number;
    cycleStartAt: number;
    /** None while the cycle is still running. */
    cycleEndAt: number | null;
    /** Strain of the cycle that begins with this sleep, that is, of the waking day. */
    strain: number;
    recovery: number;
    hrv: number | null;
    pulse: number | null;
}

export type SecondDay = 'easy' | 'hard';
type Triple<T> = [before: T, afterDayOne: T, afterDayTwo: T];

export interface SpacingSequence {
    /** Wake date after the second day. */
    wakeDate: string;
    second: SecondDay;
    strain: [dayOne: number, dayTwo: number];
    hrvMs: Triple<number | null>;
    restingBpm: Triple<number | null>;
}

const positive = (value: number | null): value is number => value !== null && Number.isFinite(value) && value > 0;
const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;

/** One night per wake date. Dates with two main sleeps are ambiguous and are left out. */
function nightsByDay(nights: readonly SpacingNight[]) {
    const days = new Map<number, SpacingNight>();
    const ambiguous = new Set<number>();
    for (const night of nights) {
        if (!validStrain(night.strain) || !validRecovery(night.recovery)) continue;
        const day = dayNumber(night.date);
        if (!Number.isInteger(day)) continue;
        if (days.has(day)) ambiguous.add(day);
        days.set(day, { ...night, hrv: positive(night.hrv) ? night.hrv : null, pulse: positive(night.pulse) ? night.pulse : null });
    }
    for (const day of ambiguous) days.delete(day);
    return days;
}

/** Whether that day's cycle ended before the next night's sleep began, with both nights on record. */
function endsBeforeNextSleep(days: ReadonlyMap<number, SpacingNight>, day: number) {
    const night = days.get(day);
    const next = days.get(day + 1);
    if (!night || !next || night.cycleEndAt === null) return false;
    return night.cycleStartAt < night.cycleEndAt && night.cycleEndAt <= next.bedAt;
}

/** The hard and easy thresholds for a day: quartiles of the recorded strain in the 28 days before it. */
function strainBand(days: ReadonlyMap<number, SpacingNight>, day: number) {
    const history: number[] = [];
    for (let earlier = day - HISTORY_DAYS; earlier < day; earlier++) {
        const night = days.get(earlier);
        if (night) history.push(night.strain);
    }
    if (history.length < MIN_HISTORY_DAYS) return null;
    return { easy: quantile(history, 0.25), hard: quantile(history, 0.75) };
}

/** hard, easy, or neither for the second day; null when the first day was not hard or history is short. */
function secondDayLabel(days: ReadonlyMap<number, SpacingNight>, day: number): SecondDay | 'neither' | null {
    const first = strainBand(days, day - 2);
    const second = strainBand(days, day - 1);
    if (!first || !second || days.get(day - 2)!.strain < first.hard) return null;
    const strain = days.get(day - 1)!.strain;
    if (strain >= second.hard) return 'hard';
    return strain <= second.easy ? 'easy' : 'neither';
}

/**
 * Every hard day followed by a hard or an easy day, read on the morning after.
 * Sequences never overlap: a morning already used as the end of one cannot start the next.
 */
export function hardDaySequences(nights: readonly SpacingNight[]): SpacingSequence[] {
    const days = nightsByDay(nights);
    const sequences: SpacingSequence[] = [];
    let lastEnd = -Infinity;
    for (const day of [...days.keys()].sort((a, b) => a - b)) {
        if (day - 2 <= lastEnd || !endsBeforeNextSleep(days, day - 1) || !endsBeforeNextSleep(days, day - 2)) continue;
        const second = secondDayLabel(days, day);
        if (second === null || second === 'neither') continue;
        // The sequence is claimed before the outcome is checked, so a missing reading cannot shift later ones.
        lastEnd = day;
        const before = days.get(day - 2)!, middle = days.get(day - 1)!, after = days.get(day)!;
        if (after.hrv === null || middle.hrv === null) continue;
        sequences.push({
            wakeDate: after.date,
            second,
            strain: [before.strain, middle.strain],
            hrvMs: [before.hrv, middle.hrv, after.hrv],
            restingBpm: [before.pulse, middle.pulse, after.pulse],
        });
    }
    return sequences;
}

export interface StageMean {
    mean: number;
    /** Half-width of the 95% interval of the mean. */
    half: number;
}

export interface SpacingArm {
    second: SecondDay;
    sequences: SpacingSequence[];
    hrvMs: Triple<StageMean>;
    restingBpm: Triple<StageMean>;
}

export interface HardDaySpacing {
    easy: SpacingArm;
    hard: SpacingArm;
}

function stageMeans(sequences: readonly SpacingSequence[], field: 'hrvMs' | 'restingBpm'): Triple<StageMean> {
    const stage = (index: 0 | 1 | 2): StageMean => {
        const stat = meanAndSe(sequences.map(sequence => sequence[field][index]).filter(positive));
        return { mean: stat.mean, half: intervalHalfWidth(stat) };
    };
    return [stage(0), stage(1), stage(2)];
}

/** Both groups with their means at each stage; none unless both groups have at least one sequence. */
export function hardDaySpacing(nights: readonly SpacingNight[]): HardDaySpacing | null {
    const sequences = hardDaySequences(nights);
    const arm = (second: SecondDay): SpacingArm => {
        const own = sequences.filter(sequence => sequence.second === second);
        return { second, sequences: own, hrvMs: stageMeans(own, 'hrvMs'), restingBpm: stageMeans(own, 'restingBpm') };
    };
    const spacing = { easy: arm('easy'), hard: arm('hard') };
    return spacing.easy.sequences.length && spacing.hard.sequences.length ? spacing : null;
}

export interface AxisScale {
    min: number;
    max: number;
    ticks: number[];
}

/** Round axis bounds and about four ticks that cover every value. */
export function axisScale(values: readonly number[], targetTicks = 4): AxisScale {
    let lo = Math.min(...values), hi = Math.max(...values);
    if (lo === hi) { lo -= 1; hi += 1; }
    const rawStep = (hi - lo) / targetTicks;
    const magnitude = 10 ** Math.floor(Math.log10(rawStep));
    const norm = rawStep / magnitude;
    const step = (norm <= 1.5 ? 1 : norm <= 3 ? 2 : norm <= 7 ? 5 : 10) * magnitude;
    const min = Math.floor(lo / step) * step;
    const max = Math.ceil(hi / step) * step;
    const ticks: number[] = [];
    for (let value = min; value <= max + step * 0.01; value += step) ticks.push(Math.abs(value) < 1e-9 ? 0 : Number(value.toFixed(2)));
    return { min, max, ticks };
}
