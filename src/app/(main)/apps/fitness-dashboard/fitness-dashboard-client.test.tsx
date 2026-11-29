import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import FitnessDashboardClient from './fitness-dashboard-client';

const years = [2024, 2025];
const sample = {
    strainData: years.map(year => ({ formatted_date: `${year}-04-11`, strain: 12 })),
    strainRecoveryData: [],
    workoutData: years.map(year => ({
        id: String(year), sport_name: 'running',
        start_time: `${year}-04-11T10:00:00Z`, end_time: `${year}-04-11T11:00:00Z`,
    })),
    monthlyTrainingDays: [],
    weekInContext: null,
};

it('names the daily chart regions with their visible headings', () => {
    const html = renderToStaticMarkup(<FitnessDashboardClient {...sample} />);
    for (const title of ['My strain journey', 'Strain vs. recovery', 'Training analytics']) {
        const sections = [...html.matchAll(/<section\b[^>]*aria-labelledby="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
        expect(sections.some(([, id, content]) => content?.includes(`id="${id}"`) && content.includes(`>${title}</h2>`))).toBe(true);
    }
});

it('identifies the active year in both chart filters', () => {
    const html = renderToStaticMarkup(<FitnessDashboardClient {...sample} />);
    expect(html.match(/<button[^>]*aria-pressed="true"[^>]*>2025<\/button>/g)).toHaveLength(2);
    expect(html.match(/<button[^>]*aria-pressed="false"[^>]*>2024<\/button>/g)).toHaveLength(2);
});
