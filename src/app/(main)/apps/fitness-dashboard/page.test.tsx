import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import Page from './page';
import { cleanMorningHistory } from './morning-history';
import type { PrivateSeries } from './private-series';
import { sampleStudyFindings } from '@/components/features/whoop/study-findings-fixture';

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('@/lib/db/db', () => ({ sql: query }));
afterEach(() => { vi.unstubAllEnvs(); query.mockReset(); });

const HOUR = 3600;
const days = Array.from({ length: 70 }, (_, i) => new Date(Date.UTC(2025, 0, 6 + i)).toISOString().slice(0, 10));
// Strain climbs through each week (4 to 16) and the next morning answers it: the harder the day, the lower the recovery.
const strainOn = (i: number) => 4 + 2 * (i % 7);

function source() {
    query.mockImplementation(async (template: TemplateStringsArray) => {
        const statement = template.join(' ');
        if (statement.includes('hrv_rmssd_ms')) {
            return { rows: days.map((date, i) => {
                const wakeAt = Date.parse(date + 'T07:00:00Z') / 1000;
                return {
                    date, strain: strainOn(i), recovery: i === 0 ? 75 : 90 - 3 * strainOn(i - 1), hrv: 45 + i % 7, pulse: 56,
                    sleepScore: 70 + i % 7, remMinutes: 90 + i % 5, sleepScored: true,
                    bedAt: wakeAt - 8 * HOUR, wakeAt, cycleStartAt: wakeAt - 8 * HOUR, cycleEndAt: wakeAt + 16 * HOUR,
                };
            }) };
        }
        if (statement.includes('FROM whoop_cycles')) return { rows: days.map((date, i) => ({ formatted_date: date, strain: strainOn(i) })) };
        if (statement.includes('FROM whoop_workouts')) {
            // A run logged at 21:30 in New York on Jan 31, which is already February in UTC.
            return { rows: [{ sport_name: 'running', start_time: new Date('2025-02-01T02:30:00Z'), end_time: new Date('2025-02-01T03:15:00Z'), timezone_offset: '-05:00' }] };
        }
        return { rows: [] };
    });
}

/** Every sentence of the written findings: any string that quotes a figure or runs to a full phrase. */
function findingSentences(value: unknown): string[] {
    if (typeof value === 'string') return /\d/.test(value) || value.length >= 20 ? [value.trim()] : [];
    return value && typeof value === 'object' ? Object.values(value).flatMap(findingSentences) : [];
}
const FINDINGS = findingSentences(sampleStudyFindings);

const PRIVATE_HEADINGS = ['Weekly Average Strain vs. Recent Pace', 'Strain vs. Recovery/HRV/Sleep', 'Daily strain bands', 'Hard-day spacing'];

it('works out the private series on the server when the switch is on, and sends no raw morning rows', async () => {
    vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA', 'true');
    vi.stubEnv('DASHBOARD_STUDY_FINDINGS', JSON.stringify(sampleStudyFindings));
    source();
    const page = await Page();
    const { props } = page;
    const series: PrivateSeries = props.privateSeries;

    // Ten full weeks at a daily mean of 10: the range needs three weeks first, and next week is suggested from the last four.
    expect(series.weeklyPace.weeks).toHaveLength(10);
    expect(series.weeklyPace.weeks[0]).toMatchObject({ start: '2025-01-06', days: 7, mean: 10, kind: 'qualifying', band: null });
    expect(series.weeklyPace.weeks[9]).toMatchObject({ status: 'within', band: { min: 10, max: 10, n: 4 } });
    expect(series.weeklyPace.next).toEqual({ start: '2025-03-17', min: 10, max: 10, avg: 10, n: 4 });

    // Each day meets the next morning: 69 pairs, the first being strain 4 with the recovery of Jan 7.
    const recovery = series.outcomes!.recovery;
    expect(recovery.day.points).toHaveLength(69);
    expect(recovery.day.points[0]).toEqual([4, 78]);
    expect(recovery.day.fit!.r).toBeCloseTo(-1);
    expect(recovery.week.points[0]).toEqual([10, 60]);
    expect(series.outcomes!.hrv.day.points[0]).toEqual([4, 46]);
    expect(series.outcomes!.sleep.day.points[0]).toEqual([4, 71]);
    expect(series.outcomes!.rem.day.points[0]).toEqual([4, 91]);

    // Ten days at each strain level. The last day (strain 16) has no next morning, which leaves that band a day short of ten.
    expect(series.bands!.bands.map(band => [band.from, band.days, band.mean])).toEqual([
        [4, 10, 78], [6, 10, 72], [8, 10, 66], [10, 10, 60], [12, 10, 54], [14, 10, 48],
    ]);

    const sent = JSON.stringify(props);
    expect(sent).not.toMatch(/"(hrvMs|restingBpm|hrv_rmssd_ms|pulse|bedAt|wakeAt|sleepScore|remMinutes|readings|nights)":/);
    const html = renderToStaticMarkup(page);
    for (const heading of PRIVATE_HEADINGS) expect(html).toContain(heading);
    // The written findings come from the server setting, travel with the series, and each card shows its own.
    expect(series.findings).toEqual(sampleStudyFindings);
    expect(html).toContain('<b>Sample recovery holds up to strain 12</b> and falls after it (a made-up figure, p = 0.5).');
    expect(html).toContain('Stats &amp; details');
});

it('shows the private charts without written findings when the server has none or they are malformed', async () => {
    const { bands, ...withoutBands } = sampleStudyFindings;
    const unusable = [undefined, '', 'not json', '[]', JSON.stringify(withoutBands), JSON.stringify({ ...sampleStudyFindings, bands: { ...bands, stats: ['one'] } })];
    for (const value of unusable) {
        vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA', 'true');
        if (value !== undefined) vi.stubEnv('DASHBOARD_STUDY_FINDINGS', value);
        source();
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const page = await Page();
        expect(page.props.privateSeries.findings).toBeNull();
        // Only a setting that is there but unusable is worth a warning, and the warning never repeats its content.
        expect(warn.mock.calls.map(call => call.join(' '))).toEqual(value ? ['DASHBOARD_STUDY_FINDINGS is set but is not a full set of study findings; the written findings are left out.'] : []);
        warn.mockRestore();
        const html = renderToStaticMarkup(page);
        for (const heading of PRIVATE_HEADINGS) expect(html).toContain(heading);
        expect(html).not.toMatch(/Stats &amp; details|Conclusion:|fd-card-takeaway"><b>/);
        vi.unstubAllEnvs();
        query.mockReset();
    }
});

it('never reads or renders the private series when the dashboard data switch is off', async () => {
    for (const value of ['false', '', '1', 'TRUE']) {
        vi.stubEnv('ALLOW_PUBLIC_DASHBOARD_DATA', value);
        vi.stubEnv('DASHBOARD_STUDY_FINDINGS', JSON.stringify(sampleStudyFindings));
        source();
        const page = await Page();
        const { props } = page;
        expect(query.mock.calls.some(([template]) => /whoop_recovery|whoop_sleep|hrv_rmssd_ms/.test(template.join(' ')))).toBe(false);
        expect(props.privateSeries).toBeUndefined();
        // The strain calendar and training charts stay public. The browser gets monthly totals, never the workouts.
        expect(props.strainData).toHaveLength(70);
        expect(props.trainingMonths).toEqual([{
            month: '2025-01', trainingDays: 1, daysInMonth: 31,
            hours: { Weightlifting: 0, Running: 0.75, Boxing: 0 }, sessions: { Weightlifting: 0, Running: 1, Boxing: 0 },
        }]);
        expect(JSON.stringify(props)).not.toMatch(/start_time|end_time|timezone_offset/);
        const html = renderToStaticMarkup(page);
        expect(html).toContain('My strain journey');
        for (const heading of PRIVATE_HEADINGS) expect(html).not.toContain(heading);
        // Nor the sentence that introduces the weekly chart, nor any of the private charts themselves.
        expect(html).not.toMatch(/recent recorded pace|data-fd-weekly|fd-compare|daily-strain-bands|conn-2/);
        // Nor a word of the written findings, in the page or in what is sent with it.
        const sent = JSON.stringify(props);
        for (const sentence of FINDINGS) {
            expect(sent).not.toContain(sentence);
            expect(html).not.toContain(sentence.replace(/&/g, '&amp;').replace(/</g, '&lt;'));
        }
        query.mockReset();
    }
});

it('lets only the page, on the server, read the written findings', () => {
    const root = join(process.cwd(), 'src');
    const files = (readdirSync(root, { recursive: true }) as string[])
        .filter(name => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
        .map(name => ({ name: name.split('\\').join('/'), text: readFileSync(join(root, name), 'utf8') }));
    // Whoever takes the reader could send the words on. Everyone but the page takes types only.
    const takes = (module: string) => files
        .filter(file => new RegExp(`^import (?!type )[^;]*from '[^']*/${module}';`, 'm').test(file.text))
        .map(file => file.name).sort();
    expect(takes('study-findings')).toEqual(['app/(main)/apps/fitness-dashboard/page.tsx']);
    expect(takes('private-series')).toEqual(['app/(main)/apps/fitness-dashboard/page.tsx']);
    // The page is a server file, and the reader has no other way to the words than the server setting.
    expect(files.find(file => file.name === 'app/(main)/apps/fitness-dashboard/page.tsx')!.text).not.toMatch(/^'use client'/);
    const reader = files.find(file => file.name === 'app/(main)/apps/fitness-dashboard/study-findings.ts')!.text;
    expect(reader).toContain('process.env.DASHBOARD_STUDY_FINDINGS');
    expect(FINDINGS.length).toBeGreaterThan(15);
});

it('cleans whole dates and never turns missing HRV into zero', () => {
    const row = { date: '2025-01-06', strain: 8, recovery: 67, hrv: 45, pulse: 58 };
    const clean = cleanMorningHistory([
        row, { ...row, strain: 12, hrv: 55 }, { ...row, date: '2025-01-07', strain: 0 },
        { ...row, date: '2025-01-08', recovery: 5 }, { ...row, date: '2025-01-09', recovery: 0 },
        { ...row, date: '2025-01-10', hrv: null, pulse: 56 }, { ...row, date: '2025-01-11', hrv: 60, pulse: null },
    ]);
    // Jan 6 has two readings and counts once, at their mean. Jan 7 has no usable strain of its own but its morning
    // still answers Jan 6; Jan 8 and 9 have excluded recoveries; Jan 10 meets Jan 11.
    expect(clean.nextMorning.hrv.day).toEqual([
        { week: '2025-01-06', days: 1, strainSum: 10, value: 45 },
        { week: '2025-01-10', days: 1, strainSum: 8, value: 60 },
    ]);
    expect(clean.nextMorning.recovery.day.map(day => day.value)).toEqual([67, 67]);
});

it('never bridges a missing wake date or uses a morning with excluded recovery', () => {
    const row = { date: '2025-01-06', strain: 8, recovery: 67, hrv: 45, pulse: 58, sleepScore: 80, remMinutes: 100 };
    const clean = cleanMorningHistory([
        row, { ...row, date: '2025-01-08' }, { ...row, date: '2025-01-09', recovery: 5 },
        { ...row, date: '2025-01-10' }, { ...row, date: '2025-01-11', sleepScore: null, remMinutes: null },
    ]);
    expect(clean.nextMorning.hrv.day).toEqual([{ week: '2025-01-10', days: 1, strainSum: 8, value: 45 }]);
    expect(clean.nextMorning.sleep.day).toEqual([]);
    expect(clean.nextMorning.rem.day).toEqual([]);
});

it('keeps only nights whose sleep was scored and timed for the hard-day comparison', () => {
    const night = { date: '2025-01-06', strain: 8, recovery: 67, hrv: 45, pulse: 58, sleepScored: true, bedAt: 100, wakeAt: 200, cycleStartAt: 100, cycleEndAt: 300 };
    const clean = cleanMorningHistory([
        night, { ...night, date: '2025-01-07', sleepScored: false }, { ...night, date: '2025-01-08', wakeAt: 50 },
        { ...night, date: '2025-01-09', cycleStartAt: null }, { ...night, date: '2025-01-10', cycleEndAt: null },
    ]);
    expect(clean.nights.map(row => [row.date, row.cycleEndAt])).toEqual([['2025-01-06', 300], ['2025-01-10', null]]);
});
