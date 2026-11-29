'use client';

import { useId, useState } from 'react';
import type { ComparisonSeries, WeeklyPoint } from './weekly-recovery';

type Measure = 'mean' | 'sum';
type Period = 'day' | 'week';

const selectStyle = 'min-h-11 max-w-full rounded-md border border-line-strong bg-surface px-3 text-ink';
const emptySeries: ComparisonSeries = { day: [], week: [] };

function scatterAxes(points: WeeklyPoint[], period: Period, measure: Measure, unit: '%' | ' ms') {
    const ceiling = unit === '%' ? 100 : points.reduce((limit, p) => Math.max(limit, 20 * Math.ceil(p.value / 20)), 20);
    const total = period === 'week' && measure === 'sum';
    const axis = period === 'day' ? 'Daily strain' : total ? 'Weekly total strain' : 'Weekly average strain';
    return {
        axis,
        dateLabel: period === 'week' ? 'Week of' : 'Strain date',
        ticks: total ? [0, 21, 42, 63, 84, 105, 126, 147] : [0, 3, 6, 9, 12, 15, 18, 21],
        ceiling,
        strain: (p: WeeklyPoint) => total ? p.strainSum : p.strainSum / p.days,
        x: (v: number) => 42 + v / (total ? 147 : 21) * 294,
        y: (v: number) => 144 - v / ceiling * 118,
    };
}

function Scatter({ title, axisLabel, unit, series, period, measure, privateUnavailable }: {
    title: string; axisLabel: string; unit: '%' | ' ms'; series: ComparisonSeries;
    period: Period; measure: Measure; privateUnavailable?: boolean;
}) {
    const id = useId();
    const points: WeeklyPoint[] = series[period];
    const { axis, dateLabel, ticks, ceiling, strain, x, y } = scatterAxes(points, period, measure, unit);
    const label = (p: WeeklyPoint) => `${dateLabel} ${p.week}: strain ${strain(p).toFixed(1)}, ${axisLabel} ${p.value.toFixed(1)}${unit}`;
    return <figure aria-labelledby={id} className="min-w-0 border-t border-line pt-4">
        <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 id={id} className="title-sm">{title}</h3>
            {points.length > 0 && <span className="text-sm tabular-nums text-muted">{points.length} {period}{points.length === 1 ? '' : 's'}</span>}
        </figcaption>
        {points.length === 0 ? <p className="mt-5 text-muted">
            {privateUnavailable ? 'Real values on the private preview (this Mac)' : 'Not enough data.'}
        </p> : <>
            <svg viewBox="0 0 350 196" role="img" aria-label={`${axis} against ${axisLabel}`}
                className="mt-4 block w-full text-xs tabular-nums text-muted">
                <text x="4" y="13" fill="currentColor">{axisLabel}</text>
                {[0, 1, 2, 3, 4].map(i => <g key={i}>
                    <line x1="42" x2="336" y1={y(i * ceiling / 4)} y2={y(i * ceiling / 4)} className="stroke-line" />
                    <text x="34" y={y(i * ceiling / 4) + 4} textAnchor="end" fill="currentColor">{i * ceiling / 4}</text>
                </g>)}
                {ticks.map(v =>
                    <text key={v} x={x(v)} y="163" textAnchor="middle" fill="currentColor">{v}</text>)}
                <text x="189" y="187" textAnchor="middle" fill="currentColor">{axis}</text>
                {points.map(p => <circle key={p.week} cx={x(strain(p))} cy={y(p.value)} r="3" className="fill-accent stroke-page" strokeWidth="0.45">
                    <title>{label(p)}</title>
                </circle>)}
            </svg>
            <details className="border-t border-line text-sm">
                <summary className="cursor-pointer py-3 text-accent">View {period === 'week' ? 'weekly' : 'daily'} values</summary>
                <div className="max-h-64 overflow-auto">
                    <table className="w-full text-left tabular-nums">
                        <caption className="sr-only">{title} by {period}</caption>
                        <thead><tr><th>{dateLabel}</th>{period === 'week' && <th>Days</th>}<th>Strain</th><th>{axisLabel}</th></tr></thead>
                        <tbody>{points.map(p => <tr key={p.week} className="border-t border-line">
                            <th scope="row" className="py-1 font-normal">{p.week}</th>
                            {period === 'week' && <td>{p.days}</td>}<td>{strain(p).toFixed(1)}</td><td>{p.value.toFixed(1)}{unit}</td>
                        </tr>)}</tbody>
                    </table>
                </div>
            </details>
        </>}
    </figure>;
}

export function WeeklyComparison({ recovery, hrv, sleep, privateUnavailable = false }: {
    recovery: ComparisonSeries;
    hrv?: ComparisonSeries;
    sleep?: ComparisonSeries;
    privateUnavailable?: boolean;
}) {
    const heading = useId();
    const [period, setPeriod] = useState<Period>('week');
    const [measure, setMeasure] = useState<Measure>('mean');
    return <section aria-labelledby={heading} className="grid min-w-0 items-start gap-6 border-t border-line pt-8 md:grid-cols-12 md:gap-12 md:pt-10">
        <div className="md:col-span-4">
            <h2 id={heading} className="title-lg">Strain vs. recovery</h2>
            <p className="body-muted mt-3 max-w-2xl">
                Source: WHOOP. Recovery is matched to strain on the same date. Overnight HRV and sleep score come from the next local morning’s main sleep, not naps.
                Dates with zero strain or recovery of exactly 0% or 5% are excluded. Days with no matching reading are skipped.
                Weeks start Monday and use only matched days. These are associations, not effects.
            </p>
            <div data-comparison-controls className="mt-5 flex flex-wrap gap-4">
                <label className="grid gap-2 text-sm font-medium">Group points by
                    <select data-period className={selectStyle} value={period}
                        onChange={event => setPeriod(event.target.value === 'day' ? 'day' : 'week')}>
                        <option value="week">Week</option><option value="day">Day</option>
                    </select>
                </label>
                {period === 'week' && <label className="grid gap-2 text-sm font-medium">Weekly strain measure
                    <select data-measure className={selectStyle} value={measure}
                        onChange={event => setMeasure(event.target.value === 'sum' ? 'sum' : 'mean')}>
                        <option value="mean">Daily average</option><option value="sum">Sum of recorded days</option>
                    </select>
                </label>}
            </div>
        </div>
        <div className="grid min-w-0 gap-8 md:col-span-8">
            <Scatter title="Recovery" axisLabel="Recovery (%)" unit="%" period={period} measure={measure} series={recovery} />
            <Scatter title="Overnight HRV" axisLabel="HRV (ms)" unit=" ms" period={period} measure={measure} series={hrv ?? emptySeries} privateUnavailable={privateUnavailable} />
            <Scatter title="Next-morning sleep score" axisLabel="Sleep score (%)" unit="%" period={period} measure={measure} series={sleep ?? emptySeries} privateUnavailable={privateUnavailable} />
        </div>
    </section>;
}
