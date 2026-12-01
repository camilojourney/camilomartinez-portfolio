import type { Finding, StudyFindings } from '@/components/features/whoop/study-findings';

/**
 * The written findings of the offline strain study, in the owner's approved words. They quote his recovery,
 * HRV, resting heart rate and sleep figures, so they are private and are never kept in this repository:
 * the server reads them from DASHBOARD_STUDY_FINDINGS, the JSON of a StudyFindings. Only the page calls this,
 * and only when the private-data switch is on.
 */
export function studyFindings(): StudyFindings | null {
    const setting = process.env.DASHBOARD_STUDY_FINDINGS;
    if (!setting) return null;
    const findings = parsed(setting);
    if (isStudyFindings(findings)) return findings;
    console.warn('DASHBOARD_STUDY_FINDINGS is set but is not a full set of study findings; the written findings are left out.');
    return null;
}

function parsed(json: string): unknown {
    try {
        return JSON.parse(json);
    } catch {
        return null;
    }
}

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isFinding = (value: unknown): value is Finding => isFields(value) && isText(value.lead) && isText(value.rest);
const isTopic = (value: unknown) => isFields(value) && isText(value.topic) && isFinding(value);
const isTextList = (value: unknown, length: number) => Array.isArray(value) && value.length === length && value.every(isText);

const isBands = (value: unknown) => isFields(value) && isFinding(value.takeaway) && isTextList(value.stats, 4) && isText(value.caveat);
const isHardDays = (value: unknown) => isFields(value) && isFinding(value.finding) && isText(value.conclusion) && isText(value.methods);
const isOutcomes = (value: unknown) =>
    isFields(value) && Array.isArray(value.rows) && value.rows.length > 0 && value.rows.every(isTopic) && isText(value.bottomLine);

function isStudyFindings(value: unknown): value is StudyFindings {
    return isFields(value) && isBands(value.bands) && isHardDays(value.hardDays) && isOutcomes(value.outcomes);
}
