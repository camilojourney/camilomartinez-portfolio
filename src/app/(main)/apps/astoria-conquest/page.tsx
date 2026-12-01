import type { Metadata } from 'next';
import Link from 'next/link';
import { AstoriaExperiment } from '@/components/features/astoria-conquest/AstoriaExperiment';
import PageShell from '@/components/shared/page-shell';
import { loadExperiment } from '@/lib/astoria/experiment';

export const metadata: Metadata = {
  title: 'Astoria Conquest',
  description:
    'A finished experiment: eight runs through Astoria, Queens, matched street by street against the map to show which streets they covered.',
  keywords: ['running', 'astoria', 'queens', 'street coverage', 'strava', 'whoop'],
};

/** Astoria Conquest: a finished experiment. The numbers and the map are final, so the page is built once and never fetches. */
export default function AstoriaConquestPage() {
  const { summary, runs, map, distanceMiles, hours, period } = loadExperiment();
  const facts = [
    ['Street covered', `${summary.coveredMiles} mi`, `of ${summary.totalMiles} miles in Astoria`],
    ['Share of the neighborhood', `${summary.percentCovered}%`, `${summary.coveredSegments} of ${summary.totalSegments.toLocaleString('en-US')} street segments`],
    ['Runs', String(runs.length), `${period.from} to ${period.to} ${period.year}`],
    ['Distance run', `${distanceMiles} mi`, `${hours} hours on foot`],
  ];
  const findings = [
    ['The matching works', `Eight GPS tracks from Strava were enough to mark ${summary.coveredSegments} single street segments as covered.`],
    [
      'Coverage costs more than distance',
      `I ran ${distanceMiles} miles to cover ${summary.coveredMiles} miles of street. Reaching new streets means running old ones again, so the route plan matters more than the mileage.`,
    ],
    ['Effort comes along for free', 'Each run carries its heart rate and WHOOP strain, so the same pipeline shows how hard a route was, not only where it went.'],
  ];
  const steps = [
    'Download every street in Astoria from OpenStreetMap.',
    "Pull each run's GPS track from Strava.",
    'Match the track to street segments and mark them covered.',
    'Add up the miles and draw the map.',
  ];

  return (
    <PageShell currentPage="apps" maxWidth="full">
      <header className="rise-in border-b border-line pb-10 md:pb-14">
        <p className="status status-live">
          Finished experiment · {period.months} {period.year}
        </p>
        <h1 className="display mt-3">Astoria Conquest</h1>
        <p className="lede mt-6 max-w-2xl">
          Can my run tracks show which streets of a neighborhood I have covered? I tested it on Astoria, Queens: eight runs, matched
          street by street against the map.
        </p>
        <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">
          {facts.map(([term, value, note]) => (
            <div key={term} className="bg-surface p-4 md:p-5">
              <dt className="caption">{term}</dt>
              <dd className="mt-1 font-serif text-3xl tabular-nums text-ink md:text-4xl">{value}</dd>
              <dd className="caption mt-1">{note}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="py-10 md:py-14">
        <AstoriaExperiment map={map} runs={runs} />
      </div>

      <section aria-labelledby="astoria-findings" className="border-t border-line py-10 md:py-14">
        <h2 id="astoria-findings" className="title-lg">What the experiment showed</h2>
        <ul aria-labelledby="astoria-findings" className="mt-8 grid gap-8 md:grid-cols-3">
          {findings.map(([title, text]) => (
            <li key={title}>
              <strong className="block text-lg font-semibold text-ink">{title}</strong>
              <span className="body-muted mt-2 block">{text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="astoria-built" className="border-t border-line py-10 md:py-14">
        <h2 id="astoria-built" className="title-lg">How it was built</h2>
        <ol aria-labelledby="astoria-built" className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step} className="border-t border-line-strong pt-4">
              <span className="caption block tabular-nums" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <span className="mt-2 block text-ink">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <p className="body-muted border-t border-line pt-6">
        This experiment is complete. The map and the numbers are final.{' '}
        <Link href="/projects/astoria-conquest" className="link mobile-link-target">
          Read how I built this
        </Link>
      </p>
    </PageShell>
  );
}
