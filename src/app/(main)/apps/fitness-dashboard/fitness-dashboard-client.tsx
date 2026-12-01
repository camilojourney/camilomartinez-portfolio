'use client';

import Link from 'next/link';
import { ActivityDistributionChart } from '@/components/features/whoop/ActivityDistributionChart';
import { ActivityHeatmap } from '@/components/features/whoop/ActivityHeatmap';
import { ChartLabelsGuide } from '@/components/features/whoop/ChartLabelsGuide';
import { WeeklyPaceChart } from '@/components/features/whoop/WeeklyPaceChart';
import PageShell from '@/components/shared/page-shell';
import type { TrainingMonth } from '@/components/features/whoop/training-months';
import type { DashboardStrainData } from '@/types/whoop';
import { PrivateSections } from './private-sections';
import type { PrivateSeries } from './private-series';
import { Section } from './section';

interface FitnessDashboardClientProps {
    strainData: DashboardStrainData[];
    trainingMonths: TrainingMonth[];
    /** Recovery, HRV, sleep and the weekly pace. Present only when the private-data switch is on. */
    privateSeries?: PrivateSeries;
    errorMessage?: string;
}

function DashboardStateCard({ eyebrow, title, description, tone = 'neutral' }: {
    eyebrow: string;
    title: string;
    description: string;
    tone?: 'neutral' | 'error';
}) {
    return (
        <div className="panel panel-pad max-w-2xl" role={tone === 'error' ? 'alert' : 'status'}>
            <span className={`status ${tone === 'error' ? 'status-danger' : ''}`}>{eyebrow}</span>
            <h2 className="title-md mt-3">{title}</h2>
            <p className="body-muted mt-3">{description}</p>
        </div>
    );
}

function Hero() {
    return (
        <header className="rise-in grid gap-8 border-b border-line pb-10 md:grid-cols-12 md:gap-12 md:pb-14">
            <div className="md:col-span-8">
                <span className="status status-live">Live data pipeline</span>
                <h1 className="display mt-3">My data dashboard</h1>
                <p className="lede mt-6">
                    Real-time insights into my health and performance. This dashboard showcases data engineering, API integration, and interactive visualization.
                </p>
                <ChartLabelsGuide />
            </div>
            <dl className="facts self-end md:col-span-4">
                <dt>Sources</dt>
                <dd>WHOOP API, Strava webhooks</dd>
                <dt>Refresh</dt>
                <dd>Every 6 hours</dd>
                <dt>Case study</dt>
                <dd><Link href="/projects/fitness-dashboard" className="link mobile-link-target">How this was built</Link></dd>
                <dt>Habits</dt>
                <dd>
                    <Link href="/apps/accountability-partner" className="link mobile-link-target" aria-label="Weekly routines on the Habits dashboard">
                        Weekly routines &#8594;
                    </Link>
                </dd>
            </dl>
        </header>
    );
}

/** Every chart section, for a dashboard that has data. */
function Sections({ strainData, trainingMonths, privateSeries }: Pick<FitnessDashboardClientProps, 'strainData' | 'trainingMonths' | 'privateSeries'>) {
    // Both training charts are drawn from the logged workouts.
    const missingSections = trainingMonths.length > 0 ? [] : ['training distribution', 'monthly consistency'];
    const pace = privateSeries?.weeklyPace;

    return (
        <div className="fd-sections">
            {missingSections.length > 0 && (
                <p className="status status-warn text-ink" role="status">
                    Partial dataset. Some sections are waiting on more synced records: {missingSections.join(', ')}.
                </p>
            )}

            <Section id="strain-heading" question="Am I consistent with my workouts?" title="My strain journey" intro={<>
                <p>
                    Movement goes beyond counting steps. It is about <strong>real effort</strong>. WHOOP&apos;s strain
                    score combines <strong>heart rate and activity</strong> to show how hard you actually push.
                </p>
                {pace && (
                    <p>
                        Weekly dots compare each qualifying week (5+ recorded days) against my <strong>recent recorded pace</strong> (the
                        last 3-4 qualifying weeks) rather than rewarding a fixed high target.
                    </p>
                )}
            </>}>
                <div className="fd-section-body">
                    <ActivityHeatmap data={strainData}>
                        {pace && pace.weeks.length > 0 && <WeeklyPaceChart pace={pace} />}
                    </ActivityHeatmap>
                </div>
            </Section>

            {privateSeries && <PrivateSections {...privateSeries} />}

            <Section id="training-heading" question="How do I distribute my training time?" title="Training analytics" intro={
                <p>
                    Time-series analysis showing training distribution across different sports and workout types.
                    Each bar reveals <strong>session counts</strong> and <strong>total hours</strong> of activity.
                </p>
            }>
                <ActivityDistributionChart months={trainingMonths} />
            </Section>

            <section aria-labelledby="cta-heading">
                <h2 id="cta-heading" className="title-lg">Want to see how this was built?</h2>
                <p className="body-muted mt-3 max-w-xl">
                    Dive into the technical architecture, challenges solved, and the data pipeline powering this dashboard.
                </p>
                <Link href="/projects/fitness-dashboard" className="btn-primary mt-6">Read the case study</Link>
            </section>
        </div>
    );
}

// One client component for the whole page: the server sends it figures only, never rendered sections.
export default function FitnessDashboardClient({ strainData, trainingMonths, privateSeries, errorMessage }: FitnessDashboardClientProps) {
    const hasAnyDashboardData = strainData.length > 0 || trainingMonths.length > 0;

    return (
        <PageShell currentPage="apps" maxWidth="full" className="fd-shell">
            <div className="fd-page">
                <Hero />
                <div className="fd-body">
                    {errorMessage ? (
                        <DashboardStateCard eyebrow="Data pipeline issue" title="The dashboard could not load" description={errorMessage} tone="error" />
                    ) : !hasAnyDashboardData ? (
                        <DashboardStateCard eyebrow="Waiting for first sync" title="Building your performance story"
                            description="No fitness data is available yet. Once new WHOOP or Strava records land in the database, this dashboard will populate automatically." />
                    ) : (
                        <Sections strainData={strainData} trainingMonths={trainingMonths} privateSeries={privateSeries} />
                    )}
                </div>
            </div>
        </PageShell>
    );
}
