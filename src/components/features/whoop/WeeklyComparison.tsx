'use client';

import { useId, useState } from 'react';
import type { WeeklyPoint } from './weekly-recovery';

type Measure = 'mean' | 'sum';

function Scatter({ title, unit, points, measure }: { title: string; measure: Measure; unit: '%' | ' ms'; points: WeeklyPoint[] }) {
    const id = useId();
    const ceiling = unit === '%' ? 100 : Math.max(20, ...points.map(p => 20 * Math.ceil(p.value / 20)));
    const total = measure === 'sum';
    const axis = total ? 'Weekly total strain' : 'Weekly average strain';
    const strain = (p: WeeklyPoint) => total ? p.strainSum : p.strainSum / p.days;
    const x = (v: number) => 42 + v / (total ? 147 : 21) * 294;
    const y = (v: number) => 144 - v / ceiling * 118;
    const label = (p: WeeklyPoint) => `Week of ${p.week}: strain ${strain(p).toFixed(1)}, ${title.toLowerCase()} ${p.value.toFixed(1)}${unit}`;
    return <figure aria-labelledby={id} className="min-w-0 border-t border-line pt-4">
        <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 id={id} className="title-sm">{title}</h3>
            {points.length > 0 && <span className="text-sm tabular-nums text-muted">{points.length} {points.length === 1 ? 'week' : 'weeks'}</span>}
        </figcaption>
        {points.length === 0 ? <p className="mt-5 text-muted">
            {unit === ' ms' ? 'Weekly HRV data is not connected yet.' : 'No weeks have both strain and recovery readings.'}
        </p> : <>
            <svg viewBox="0 0 350 196" role="img" aria-label={`${axis} against average ${title.toLowerCase()} (${unit.trim()})`}
                className="mt-4 block w-full text-xs tabular-nums text-muted">
                <text x="4" y="13" fill="currentColor">{unit === '%' ? 'Recovery (%)' : 'HRV (ms)'}</text>
                {[0, 1, 2, 3, 4].map(i => <g key={i}>
                    <line x1="42" x2="336" y1={y(i * ceiling / 4)} y2={y(i * ceiling / 4)} className="stroke-line" />
                    <text x="34" y={y(i * ceiling / 4) + 4} textAnchor="end" fill="currentColor">{i * ceiling / 4}</text>
                </g>)}
                {(total ? [0, 21, 42, 63, 84, 105, 126, 147] : [0, 3, 6, 9, 12, 15, 18, 21]).map(v =>
                    <text key={v} x={x(v)} y="163" textAnchor="middle" fill="currentColor">{v}</text>)}
                <text x="189" y="187" textAnchor="middle" fill="currentColor">{axis}</text>
                {points.map(p => <circle key={p.week} cx={x(strain(p))} cy={y(p.value)} r="3" className="fill-accent stroke-page" strokeWidth="0.45">
                    <title>{label(p)}</title>
                </circle>)}
            </svg>
            <details className="border-t border-line text-sm">
                <summary className="cursor-pointer py-3 text-accent">View weekly values</summary>
                <div className="max-h-64 overflow-auto">
                    <table className="w-full text-left tabular-nums">
                        <caption className="sr-only">{title} by week</caption>
                        <thead><tr><th>Week of</th><th>Days</th><th>Strain</th><th>{unit === '%' ? 'Recovery' : 'HRV'}</th></tr></thead>
                        <tbody>{points.map(p => <tr key={p.week} className="border-t border-line">
                            <th scope="row" className="py-1 font-normal">{p.week}</th>
                            <td>{p.days}</td><td>{strain(p).toFixed(1)}</td><td>{p.value.toFixed(1)}{unit}</td>
                        </tr>)}</tbody>
                    </table>
                </div>
            </details>
        </>}
    </figure>;
}

export function WeeklyComparison({ recovery, hrv = [] }: { recovery: WeeklyPoint[]; hrv?: WeeklyPoint[] }) {
    const [measure, setMeasure] = useState<Measure>('mean');
    return <section aria-label="Weekly strain comparison" className="grid min-w-0 items-start gap-6 md:grid-cols-12 md:gap-12">
        <div className="md:col-span-4">
            <h2 className="title-lg">Strain across weeks</h2>
            <p className="body-muted mt-3 max-w-2xl">Source: WHOOP daily strain and recovery records, from the first available date. Each dot is one Monday-start week. Only dates with both measures count; days with zero strain or recovery scores of 0 or 5 are left out. Partial weeks use recorded days only. HRV uses the local wake date from the linked main sleep, not a nap. Recovery and HRV reflect the night before; strain accumulates later in the day. A same-week comparison cannot establish cause.</p>
            <label className="mt-5 inline-flex flex-wrap items-center gap-3 text-sm font-medium">Weekly strain measure
                <select className="min-h-11 rounded-md border border-line-strong bg-surface px-3 text-ink" value={measure}
                    onChange={event => setMeasure(event.target.value === 'sum' ? 'sum' : 'mean')}>
                    <option value="mean">Daily average</option><option value="sum">Sum of recorded days</option>
                </select>
            </label>
            <p className="mt-5 text-sm text-muted">Neither recovery nor HRV showed a clear weekly strain sweet spot in the records through November 2026. A weekly total also reflects how many days were recorded.</p>
        </div>
        <div className="grid min-w-0 gap-8 md:col-span-8">
            <Scatter title="Recovery" unit="%" measure={measure} points={recovery} />
            <Scatter title="Heart rate variability" unit=" ms" measure={measure} points={hrv} />
        </div>
    </section>;
}
