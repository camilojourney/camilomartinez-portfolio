import { HardDaySpacingChart } from '@/components/features/whoop/HardDaySpacingChart';
import { StrainBandsChart } from '@/components/features/whoop/StrainBandsChart';
import { StrainOutcomes } from '@/components/features/whoop/StrainOutcomes';
import type { HardDaySpacing } from '@/components/features/whoop/hard-day-spacing';
import type { StrainBands } from '@/components/features/whoop/strain-outcomes';
import type { StudyFindings } from '@/components/features/whoop/study-findings';
import type { PrivateSeries } from './private-series';
import { Section } from './section';

/** Recovery by strain band. The takeaway and the fold-out are written findings, shown when the server has them. */
function BandsCard({ bands, findings }: { bands: StrainBands; findings?: StudyFindings['bands'] }) {
    return (
        <figure className="fd-data-figure panel fd-card" id="daily-strain-bands">
            <div className="fd-card-head">
                <p className="fd-method-label">Exploratory analysis</p>
                <h3 className="title-sm fd-card-title">Next-morning recovery by prior-day strain band</h3>
            </div>
            {findings && <figcaption className="fd-card-takeaway"><b>{findings.takeaway.lead}</b>{findings.takeaway.rest}</figcaption>}
            <StrainBandsChart {...bands} />
            {findings && (
                <details className="fd-methods-details">
                    <summary>Stats &amp; details</summary>
                    <div className="fd-methods-details-body">
                        <p className="chart-stats">
                            <strong>{findings.stats[0]}</strong>
                            <span>{findings.stats[1]}</span>
                            <span className="stat-sig">{findings.stats[2]}</span>
                            <span>{findings.stats[3]}</span>
                        </p>
                        <p className="conn-caveat">{findings.caveat}</p>
                    </div>
                </details>
            )}
        </figure>
    );
}

/** A hard day followed by an easy or another hard day. The finding, conclusion and methods line are written findings. */
function HardDayCard({ spacing, findings }: { spacing: HardDaySpacing; findings?: StudyFindings['hardDays'] }) {
    return (
        <article className="conn-card panel fd-card" id="conn-2" aria-labelledby="conn-title-2">
            <div className="fd-card-head">
                <p className="fd-method-label">Pre-specified observational hypothesis test</p>
                <h3 id="conn-title-2" className="title-sm fd-card-title">After a hard day, how does an easy day compare with another hard day?</h3>
                <p className="fd-def-line"><strong>Definition:</strong> Hard day = daily strain in the top 25% of the prior 28 days; easy day = bottom 25%.</p>
            </div>
            {findings && <p className="conn-finding"><b>{findings.finding.lead}</b>{findings.finding.rest}</p>}
            <HardDaySpacingChart {...spacing} />
            {findings && <p className="fd-card-conclusion"><strong>Conclusion:</strong> {findings.conclusion}</p>}
            <details className="fd-methods-details">
                <summary>Methods &amp; caveats</summary>
                <div className="fd-methods-details-body">
                    {findings && <p className="fd-card-meta">{findings.methods}</p>}
                    <p className="conn-caveat"><b>Caveats:</b> Nonoverlapping sequences with next main sleep only (no bridging gaps), adjusted for first-day strain and morning HRV before the second-day choice. Choosing an easy day because you already feel unwell cannot be ruled out by observational adjustment.</p>
                </div>
            </details>
        </article>
    );
}

/** The sections that show recovery, HRV, sleep and resting heart rate. Rendered only behind the private-data switch. */
export function PrivateSections({ outcomes, bands, spacing, findings }: Pick<PrivateSeries, 'outcomes' | 'bands' | 'spacing' | 'findings'>) {
    return (
        <>
            {outcomes && (
                <Section id="recovery-heading" question="What follows a recorded strain day?" title="Strain vs. Recovery/HRV/Sleep" titleClass="fd-recovery-title"
                    intro={<p>Each dot pairs <strong>morning recovery</strong> with strain accumulated in the previous recorded cycle. Missing days can separate the two. The trend shows association, not cause.</p>}>
                    <StrainOutcomes analysis={outcomes} findings={findings?.outcomes} />
                </Section>
            )}
            {bands && (
                <Section id="daily-bands-heading" question="How does recovery vary across strain levels?" title="Daily strain bands"
                    intro={<p>Next-morning recovery grouped by prior-day strain in <strong>2-point bands</strong>.</p>}>
                    <div className="fd-extra-findings fd-section-body">
                        <BandsCard bands={bands} findings={findings?.bands} />
                    </div>
                </Section>
            )}
            {spacing && (
                <Section id="hard-day-spacing-heading" question="What follows two hard days in a row?" title="Hard-day spacing"
                    intro={<p>Wake HRV and resting heart rate after <strong>two hard days</strong> vs. a hard day followed by an <strong>easy day</strong>.</p>}>
                    <div className="fd-extra-findings fd-section-body">
                        <HardDayCard spacing={spacing} findings={findings?.hardDays} />
                    </div>
                </Section>
            )}
        </>
    );
}
