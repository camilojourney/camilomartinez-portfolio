'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { StudyFindings } from './study-findings';
import { fitLines, fitSummary, isNotable, isPercent, outcomeGroup, shortFit, trendSpan, type OutcomeAnalysis, type OutcomeKey, type OutcomeView, type Period } from './strain-outcomes';

type Tab = 'recovery' | 'hrv' | 'sleep' | 'conclusions';
type SleepMeasure = 'sleep' | 'rem';

const TABS: ReadonlyArray<[Tab, string]> = [['recovery', 'Recovery'], ['hrv', 'HRV'], ['sleep', 'Sleep'], ['conclusions', 'Conclusions']];
const AXIS_LABEL: Record<OutcomeKey, string> = { recovery: 'Recovery Score (%)', hrv: 'HRV (ms)', sleep: 'Sleep score (%)', rem: 'REM (minutes)' };
const META_LABEL: Record<OutcomeKey, string> = { recovery: 'Recovery Score (%)', hrv: 'Overnight HRV (ms)', sleep: 'Sleep score (%)', rem: 'REM sleep (minutes)' };
const TABLE_ROWS: ReadonlyArray<[string, OutcomeKey]> = [['Recovery (%)', 'recovery'], ['HRV (ms)', 'hrv'], ['Sleep score (%)', 'sleep'], ['REM sleep (min)', 'rem']];
// The chart is drawn in a 600 x 500 box: strain 0-21 across, the outcome up to its ceiling.
const PLOT = { left: 60, right: 560, top: 40, bottom: 440 };
const plotX = (strain: number) => PLOT.left + strain / 21 * (PLOT.right - PLOT.left);
const plotY = (value: number, ceiling: number) => PLOT.bottom - value / ceiling * (PLOT.bottom - PLOT.top);

const tenth = (value: number) => Math.round(value * 10) / 10;

/** The dashed trend across the strains in view, kept inside the plot area. */
function TrendLine({ view }: { view: OutcomeView }) {
    const fit = view.fit;
    if (!fit || !view.points.length) return null;
    const strains = view.points.map(point => point[0]);
    const first = Math.min(...strains);
    const span = trendSpan(fit, first, Math.max(...strains), view.ceiling);
    if (!span) return null;
    const at = (strain: number) => [plotX(strain), plotY(fit.intercept + fit.slope * strain, view.ceiling)] as const;
    const [x0, y0] = at(first), [x1, y1] = at(span[0]), [x2, y2] = at(span[1]);
    // The dashes keep the rhythm of the whole line, so a line that enters the plot late is not redrawn from its first dash.
    return (
        <line aria-hidden="true" x1={tenth(x1)} y1={tenth(y1)} x2={tenth(x2)} y2={tenth(y2)}
            stroke="rgb(var(--accent))" strokeWidth="2" strokeDasharray="6 5" strokeDashoffset={tenth(Math.hypot(x1 - x0, y1 - y0))} />
    );
}

function Scatter({ view, outcome, period }: { view: OutcomeView; outcome: OutcomeKey; period: Period }) {
    const unit = isPercent(outcome) ? '%' : '';
    const [fit, shuffle] = fitLines(view, period);
    return (
        <>
            <div className="fd-live-frame">
                <svg role="img" aria-label={`${AXIS_LABEL[outcome]} by strain`} viewBox="0 0 600 500" preserveAspectRatio="xMidYMid meet">
                    <g aria-hidden="true">
                        {[40, 140, 240, 340].map(y => <line key={y} x1={PLOT.left} y1={y} x2={PLOT.right} y2={y} stroke="rgb(var(--line))" strokeWidth="1" />)}
                        {[5, 10, 15, 20].map(strain => <line key={strain} x1={plotX(strain)} y1={PLOT.top} x2={plotX(strain)} y2={PLOT.bottom} stroke="rgb(var(--line))" strokeWidth="1" />)}
                    </g>
                    <line x1={PLOT.left} y1={PLOT.bottom} x2={PLOT.right} y2={PLOT.bottom} stroke="rgb(var(--line-strong))" strokeWidth="1" />
                    <line x1={PLOT.left} y1={PLOT.top} x2={PLOT.left} y2={PLOT.bottom} stroke="rgb(var(--line-strong))" strokeWidth="1" />
                    {[0, 5, 10, 15, 20].map(strain => (
                        <text key={strain} x={plotX(strain)} y="460" textAnchor="middle" fill="rgb(var(--muted))" fontSize="var(--type-chart)">{strain}</text>
                    ))}
                    {[0, 1, 2, 3, 4].map(step => (
                        <text key={step} x="52" y={444 - step * 100} textAnchor="end" fill="rgb(var(--muted))" fontSize="var(--type-chart)">{step * view.ceiling / 4}{unit}</text>
                    ))}
                    <text x="310" y="490" textAnchor="middle" fill="rgb(var(--muted))" fontSize="var(--type-chart)" fontWeight="300">{period === 'week' ? 'Average daily strain' : 'Daily strain'}</text>
                    <text x="20" y="240" textAnchor="middle" fill="rgb(var(--muted))" fontSize="var(--type-chart)" fontWeight="300" transform="rotate(-90, 20, 240)">{AXIS_LABEL[outcome]}</text>
                    {/* One dot per pair, in time order, with the trend drawn over them inside the plot area. */}
                    <g aria-hidden="true" stroke="rgb(var(--surface))" strokeWidth="0.8">
                        {view.points.map(([strain, value], index) => (
                            <circle key={index} cx={tenth(plotX(strain))} cy={tenth(plotY(value, view.ceiling))} r="4.8" data-group={outcomeGroup(value, view.cutoffs)} />
                        ))}
                    </g>
                    <TrendLine view={view} />
                </svg>
            </div>
            <div className="fd-live-stats">
                <p>{fit}</p>
                <p>{shuffle}</p>
            </div>
        </>
    );
}

function metaLine(outcome: OutcomeKey, period: Period) {
    const dot = period === 'week'
        ? '1 dot = 1 Monday-start week average (excludes zero strain and 0% or 5% recovery)'
        : '1 dot = 1 recorded day pair (prior waking-day strain vs. next-morning outcome)';
    return `${dot} \u00b7 ${META_LABEL[outcome]}`;
}

/** A card of this section: the "Exploratory analysis" label, a title and the line under it. */
function ChartCard({ title, note, children }: { title: string; note: ReactNode; children: ReactNode }) {
    return (
        <div className="panel fd-card fd-chart-card">
            <div className="fd-card-head">
                <p className="fd-method-label">Exploratory analysis</p>
                <h3 className="title-sm fd-chart-title">{title}</h3>
                {note}
            </div>
            {children}
        </div>
    );
}

function ScatterCard({ title, analysis, outcome, period, children }: {
    title: string; analysis: OutcomeAnalysis; outcome: OutcomeKey; period: Period; children?: ReactNode;
}) {
    return (
        <ChartCard title={title} note={<p className="fd-card-meta">{metaLine(outcome, period)}</p>}>
            <Scatter view={analysis[outcome][period]} outcome={outcome} period={period} />
            {children}
            {analysis[outcome][period].points.length === 0 && <p className="fd-live-note">Insufficient paired observations in this view.</p>}
        </ChartCard>
    );
}

/** What the three dot colors mean, from the best group to the worst. */
function ColorKey({ label, names }: { label: string; names: [best: string, middle: string, worst: string] }) {
    return (
        <ul className="fd-compare-legend fd-compare-shared-key" aria-label={label}>
            <li><span className="bg-live" />{names[0]}</li>
            <li><span className="bg-warn" />{names[1]}</li>
            <li><span className="bg-danger" />{names[2]}</li>
        </ul>
    );
}

/** The live Day vs. Week fit for each outcome, as a table on a wide card and a short list on a narrow one. */
function FitTable({ analysis }: { analysis: OutcomeAnalysis }) {
    const tone = (view: OutcomeView) => isNotable(view) ? 'notable' : undefined;
    return (
        <div className="fd-conclusions-live-wrap">
            <table className="fd-fit-table">
                <caption className="sr-only">Live Day vs. Week correlations for Recovery, HRV, Sleep score, and REM</caption>
                <thead>
                    <tr><th scope="col">LIVE METRIC</th><th scope="col">BY DAY (r · block p)</th><th scope="col">BY WEEK (r · block p)</th></tr>
                </thead>
                <tbody>
                    {TABLE_ROWS.map(([label, key]) => (
                        <tr key={key}>
                            <th scope="row">{label}</th>
                            <td data-tone={tone(analysis[key].day)}>{fitSummary(analysis[key].day)}</td>
                            <td data-tone={tone(analysis[key].week)}>{fitSummary(analysis[key].week)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="fd-fit-list" role="group" aria-label="Live Day vs. Week correlations for Recovery, HRV, Sleep score, and REM">
                <p className="fd-fit-list-head">LIVE FIT (BY DAY / BY WEEK)</p>
                <dl>
                    {TABLE_ROWS.map(([label, key]) => (
                        <div key={key}>
                            <dt>{label}</dt>
                            <dd data-tone={tone(analysis[key].day)}>Day: {fitSummary(analysis[key].day)}{'  |  '}Wk: {shortFit(analysis[key].week)}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </div>
    );
}

/** One written conclusion per topic: a bold opening, then the rest of the sentence. */
function FindingRows({ rows }: { rows: StudyFindings['outcomes']['rows'] }) {
    return (
        <ul className="fd-conclusions-list">
            {rows.map(row => (
                <li key={row.topic} className="fd-conclusions-row">
                    <span className="fd-conclusions-kicker">{row.topic}</span>
                    <p className="fd-conclusions-body"><strong>{row.lead}</strong>{row.rest}</p>
                </li>
            ))}
        </ul>
    );
}

/** The written conclusions, when the server has them, around the live Day vs. Week fit. */
function Conclusions({ analysis, findings }: { analysis: OutcomeAnalysis; findings?: StudyFindings['outcomes'] }) {
    return (
        <ChartCard title="Conclusions from Recovery, HRV, and Sleep"
            note={<p className="fd-card-takeaway">Key patterns across prior-day strain and next-morning outcomes (observational associations, not proof of cause).</p>}>
            {findings && <FindingRows rows={findings.rows} />}
            <FitTable analysis={analysis} />
            {findings && <p className="fd-conclusions-takeaway"><strong>Bottom line:</strong> {findings.bottomLine}</p>}
        </ChartCard>
    );
}

/** Strain against next-morning Recovery, HRV and Sleep, by day or by week, with the written conclusions. */
export function StrainOutcomes({ analysis, findings }: { analysis: OutcomeAnalysis; findings?: StudyFindings['outcomes'] }) {
    const [tab, setTab] = useState<Tab>('recovery');
    const [period, setPeriod] = useState<Period>('day');
    const [sleepMeasure, setSleepMeasure] = useState<SleepMeasure>('sleep');
    const [vertical, setVertical] = useState(false);
    const tabs = useRef<HTMLDivElement>(null);

    // The tabs stack in a side rail from a tablet up, and the arrow keys follow the layout.
    useEffect(() => {
        const desktop = matchMedia('(min-width: 768px)');
        const update = () => setVertical(desktop.matches);
        update();
        desktop.addEventListener('change', update);
        return () => desktop.removeEventListener('change', update);
    }, []);

    const onTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
        const index = TABS.findIndex(([key]) => key === tab);
        const destination = {
            Home: 0,
            End: TABS.length - 1,
            [vertical ? 'ArrowDown' : 'ArrowRight']: (index + 1) % TABS.length,
            [vertical ? 'ArrowUp' : 'ArrowLeft']: (index + TABS.length - 1) % TABS.length,
        }[event.key];
        if (destination === undefined) return;
        event.preventDefault();
        setTab(TABS[destination]![0]);
        tabs.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[destination]?.focus();
    };

    const radio = <T extends string>(name: string, value: T, current: T, label: string, select: (value: T) => void) => (
        <label><input type="radio" name={name} value={value} checked={current === value} onChange={() => select(value)} /> {label}</label>
    );
    const panel = (key: Tab) => ({ role: 'tabpanel', id: `fitness-panel-${key}`, 'aria-labelledby': `fitness-tab-${key}`, hidden: tab !== key });

    return (
        <div className="fd-compare fd-section-body">
            <div>
                <div ref={tabs} role="tablist" aria-label="Strain comparison" aria-orientation={vertical ? 'vertical' : 'horizontal'} className="fd-compare-tabs" onKeyDown={onTabKey}>
                    {TABS.map(([key, label]) => (
                        <button key={key} type="button" role="tab" id={`fitness-tab-${key}`} aria-selected={tab === key}
                            aria-controls={`fitness-panel-${key}`} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>
                            {label}
                        </button>
                    ))}
                </div>
                {tab !== 'conclusions' && (
                    <fieldset className="fd-compare-switch">
                        <legend>Group by</legend>
                        {radio('fitness-period', 'day', period, 'Day', setPeriod)}
                        {radio('fitness-period', 'week', period, 'Week', setPeriod)}
                    </fieldset>
                )}
                {tab === 'recovery' && <ColorKey label="Recovery color key" names={['Optimal (67%+)', 'Moderate (34% to under 67%)', 'Poor (under 34%)']} />}
                {(tab === 'hrv' || tab === 'sleep') && <ColorKey label="Outcome percentile ranges" names={['Upper third (67–100%)', 'Middle third (33–<67%)', 'Lower third (0–<33%)']} />}
            </div>
            <div className="fd-compare-content">
                <div {...panel('recovery')}>
                    {tab === 'recovery' && <ScatterCard title="Strain vs. Recovery" analysis={analysis} outcome="recovery" period={period} />}
                </div>
                <div {...panel('hrv')}>
                    {tab === 'hrv' && <ScatterCard title="Strain vs. HRV" analysis={analysis} outcome="hrv" period={period} />}
                </div>
                <div {...panel('sleep')}>
                    {tab === 'sleep' && (
                        <ScatterCard title="Strain vs. Sleep" analysis={analysis} outcome={sleepMeasure} period={period}>
                            <fieldset className="fd-compare-switch fd-sleep-switch">
                                <legend>Sleep measure</legend>
                                {radio('fitness-sleep', 'sleep', sleepMeasure, 'Sleep score', setSleepMeasure)}
                                {radio('fitness-sleep', 'rem', sleepMeasure, 'REM', setSleepMeasure)}
                            </fieldset>
                        </ScatterCard>
                    )}
                </div>
                <div {...panel('conclusions')}>
                    {tab === 'conclusions' && <Conclusions analysis={analysis} findings={findings} />}
                </div>
            </div>
        </div>
    );
}
