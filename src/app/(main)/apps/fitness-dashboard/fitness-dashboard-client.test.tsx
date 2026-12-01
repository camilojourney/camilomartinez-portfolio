import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import FitnessDashboardClient from './fitness-dashboard-client';
import { privateSeries } from './private-series';
import { sampleStudyFindings } from '@/components/features/whoop/study-findings-fixture';
import { trainingMonths } from '@/components/features/whoop/training-months';

const years = [2024, 2025];
const sample = {
    strainData: years.map(year => ({ formatted_date: `${year}-04-11`, strain: 12 })),
    trainingMonths: trainingMonths(years.map(year => ({
        sport_name: 'running', start_time: `${year}-04-11T10:00:00Z`, end_time: `${year}-04-11T11:00:00Z`, timezone_offset: '+00:00',
    }))),
};

const labelledSections = (html: string) =>
    [...html.matchAll(/<section\b[^>]*aria-labelledby="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)]
        .flatMap(([, id, content]) => content!.match(new RegExp(`<h2[^>]*id="${id}"[^>]*>([^<]*)</h2>`))?.[1] ?? []);

it('names each public chart region with its visible heading', () => {
    const html = renderToStaticMarkup(<FitnessDashboardClient {...sample} />);
    expect(labelledSections(html)).toEqual(['My strain journey', 'Training analytics', 'Want to see how this was built?']);
});

it('adds the private regions, in page order, only when their series are passed', () => {
    const days = Array.from({ length: 70 }, (_, i) => new Date(Date.UTC(2025, 0, 6 + i)).toISOString().slice(0, 10));
    const strain = (i: number) => 4 + 2 * (i % 7);
    const series = privateSeries(
        days.map((formatted_date, i) => ({ formatted_date, strain: strain(i) })),
        days.map((date, i) => ({ date, strain: strain(i), recovery: i === 0 ? 75 : 90 - 3 * strain(i - 1), hrv: 45 + i % 7, pulse: 56 })),
        sampleStudyFindings,
    );
    const html = renderToStaticMarkup(<FitnessDashboardClient {...sample} privateSeries={series} />);
    // No scored nights were given, so there is nothing to compare for hard-day spacing and the section stays out.
    expect(labelledSections(html)).toEqual([
        'My strain journey', 'Strain vs. Recovery/HRV/Sleep', 'Daily strain bands', 'Training analytics', 'Want to see how this was built?',
    ]);
    expect(html).toContain('Weekly Average Strain vs. Recent Pace');
    // Each private card shows the written finding that came with the series, and nothing of it shows without them.
    expect(html).toContain(sampleStudyFindings.bands.caveat);
    expect(renderToStaticMarkup(<FitnessDashboardClient {...sample} />)).not.toContain(sampleStudyFindings.bands.caveat);
    // Without written findings the charts still show; only the sentences and their fold-out are left out.
    const bare = renderToStaticMarkup(<FitnessDashboardClient {...sample} privateSeries={{ ...series, findings: null }} />);
    expect(labelledSections(bare)).toEqual(labelledSections(html));
    expect(bare).not.toMatch(/Stats &amp; details|fd-card-takeaway"><b>/);
});

it('identifies the active year in each chart filter', () => {
    const html = renderToStaticMarkup(<FitnessDashboardClient {...sample} />);
    // One picker on the strain calendar and one shared by the training charts.
    expect(html.match(/<button[^>]*aria-pressed="true"[^>]*>2025<\/button>/g)).toHaveLength(2);
    expect(html.match(/<button[^>]*aria-pressed="false"[^>]*>2024<\/button>/g)).toHaveLength(2);
});

it('says so when nothing has synced or the load failed, instead of drawing empty charts', () => {
    const empty = renderToStaticMarkup(<FitnessDashboardClient strainData={[]} trainingMonths={[]} />);
    expect(empty).toContain('Waiting for first sync');
    expect(empty).not.toContain('My strain journey');
    const failed = renderToStaticMarkup(<FitnessDashboardClient {...sample} errorMessage="Unable to load dashboard data right now." />);
    expect(failed).toMatch(/role="alert"[\s\S]*Unable to load dashboard data right now\./);
    expect(failed).not.toContain('My strain journey');
});

it('flags the training charts as waiting when only strain has synced', () => {
    const html = renderToStaticMarkup(<FitnessDashboardClient strainData={sample.strainData} trainingMonths={[]} />);
    expect(html).toContain('Partial dataset. Some sections are waiting on more synced records: training distribution, monthly consistency.');
    expect(html).toContain('No Activity Data Yet');
});
