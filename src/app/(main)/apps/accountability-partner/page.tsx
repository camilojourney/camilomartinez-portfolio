import type { Metadata } from 'next';
import { AccountabilityDashboard } from '@/components/features/whoop/AccountabilityDashboard';
import Link from 'next/link';
import PageShell from '@/components/shared/page-shell';
import { isMissingDatabaseConfig } from '@/lib/db/db-errors';
import { SITE_NAME } from '@/lib/site';
import { WhoopDatabaseService } from '@/lib/db/whoop-database';
import type { WeeklyHabits } from '@/lib/services/weekly-habits';
import '@/styles/habits.css';

export const metadata: Metadata = {
    // The apps layout names the section and passes no template down, so the site name is added here.
    title: { absolute: `Accountability Partner | ${SITE_NAME}` },
    description: 'My public accountability board tracking weekly training days, meditation sessions, and wake, workout, and sleep timing consistency.',
};

// Configure Incremental Static Regeneration (ISR) with 6-hour revalidation
export const dynamic = 'auto';
export const dynamicParams = true;
export const revalidate = 21600; // Revalidate every 6 hours (21600 seconds)

/** Every stored week, oldest first; none when the database is not configured or cannot be read. */
async function getWeeklyHabits(): Promise<WeeklyHabits[]> {
    try {
        return await new WhoopDatabaseService().getWeeklyHabits();
    } catch (error) {
        if (!isMissingDatabaseConfig(error)) {
            console.error('Error fetching weekly habits data:', error);
        }
        return [];
    }
}

export default async function AccountabilityPartnerPage() {
    const weeks = await getWeeklyHabits();
    // One clock for the whole board: the browser never works out "last week" on its own.
    const today = new Date().toISOString().slice(0, 10);

    return (
        <PageShell currentPage="apps" maxWidth="full">
            <header className="rise-in grid gap-8 border-b border-line pb-10 md:grid-cols-12 md:gap-12">
                <div className="md:col-span-7">
                    <span className="status status-live">Public commitment tracker</span>
                    <h1 className="display mt-3">Accountability Partner</h1>
                    <p className="lede mt-6">
                        My public accountability board. It shows how consistent I am for everyone to see. I'm not looking for perfection; my goal is data that reflects reality.
                    </p>
                </div>
                <dl className="facts self-end md:col-span-5">
                    <dt>Rule</dt>
                    <dd>Consistency. The ideal would be close to zero.</dd>
                    <dt>Source</dt>
                    <dd>WHOOP API, refreshed every 6 hours</dd>
                    <dt>Counts</dt>
                    <dd>I only log the workouts and meditation in WHOOP, Strava, or on my Apple Watch. A day I forget to log shows as a day without one.</dd>
                    <dt>Case study</dt>
                    <dd>
                        <Link href="/projects/accountability-partner" className="link mobile-link-target hb-nowrap">
                            Why I built this
                        </Link>
                    </dd>
                    <dt>Fitness</dt>
                    <dd>
                        <Link href="/apps/fitness-dashboard" className="link mobile-link-target hb-nowrap" aria-label="Strain and recovery on the Fitness dashboard">
                            Strain and recovery →
                        </Link>
                    </dd>
                </dl>
            </header>

            <AccountabilityDashboard weeks={weeks} today={today} />

            <section className="hb-section border-t border-line" aria-labelledby="accountability-cta">
                <h2 id="accountability-cta" className="title-lg">Want to see how this was built?</h2>
                <p className="body-muted mt-3 max-w-xl">Learn about the motivation, technical challenges, and how I track how consistent I am.</p>
                <Link href="/projects/accountability-partner" className="btn-primary mt-6">
                    Read the case study
                </Link>
            </section>
        </PageShell>
    );
}
