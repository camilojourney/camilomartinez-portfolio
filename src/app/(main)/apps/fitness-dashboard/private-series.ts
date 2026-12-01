import { hardDaySpacing, type HardDaySpacing } from '@/components/features/whoop/hard-day-spacing';
import { analyzeOutcomes, hasOutcomePoints, outcomePoints, recoveryByStrainBand, type OutcomeAnalysis, type StrainBands } from '@/components/features/whoop/strain-outcomes';
import type { StudyFindings } from '@/components/features/whoop/study-findings';
import { weeklyPace, weeklyStrainHistory, type WeeklyPace } from '@/components/features/whoop/weekly-pace';
import type { DashboardStrainData } from '@/types/whoop';
import { cleanMorningHistory } from './morning-history';

/** Everything the page shows only when the private-data switch is on. Worked out on the server. */
export interface PrivateSeries {
    weeklyPace: WeeklyPace;
    /** None when no day could be paired with its next morning. */
    outcomes: OutcomeAnalysis | null;
    bands: StrainBands | null;
    spacing: HardDaySpacing | null;
    /** The written study findings shown beside those charts. None when the server has not been given them. */
    findings: StudyFindings | null;
}

export function privateSeries(
    strain: DashboardStrainData[], mornings: Parameters<typeof cleanMorningHistory>[0], findings: StudyFindings | null = null,
): PrivateSeries {
    const { nextMorning, nights } = cleanMorningHistory(mornings);
    const outcomes = analyzeOutcomes(nextMorning);
    return {
        weeklyPace: weeklyPace(weeklyStrainHistory(strain.map(day => [day.formatted_date, day.strain]))),
        outcomes: hasOutcomePoints(outcomes) ? outcomes : null,
        bands: recoveryByStrainBand(outcomePoints(nextMorning.recovery.day)),
        spacing: hardDaySpacing(nights),
        findings,
    };
}
