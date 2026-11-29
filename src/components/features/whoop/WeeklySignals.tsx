import type { ReactNode } from 'react';
import type { weeklySignals } from './weekly-signals';

type Signals = NonNullable<ReturnType<typeof weeklySignals>>;
type Measured = Signals['strain'];

function display(value: number | null, unit = '', digits = 1) {
    return value === null ? 'Not available' : value.toFixed(digits) + unit;
}

function Readout({ title, note, children }: { title: string; note: string; children: ReactNode }) {
    return <section aria-label={title} className="min-w-0 border-t border-line pt-5">
        <h3 className="title-sm">{title}</h3>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted">{note}</p>
        <div className="mt-4">{children}</div>
    </section>;
}

function Measures({ headers, rows }: { headers: [string, string, string]; rows: [string, string, string][] }) {
    return <table className="w-full table-fixed text-left text-sm tabular-nums">
        <thead><tr>{headers.map((label, i) => <th key={label} scope="col"
            className={i ? 'pb-2 text-right font-medium text-muted' : 'w-2/5 pb-2 font-medium text-muted'}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(([label, a, b]) => <tr className="border-t border-line" key={label}>
            <th scope="row" className="py-2 pr-1 font-medium">{label}</th>
            <td className="py-2 text-right">{a}</td><td className="py-2 pl-1 text-right">{b}</td>
        </tr>)}</tbody>
    </table>;
}

function weekRow(label: string, point: Measured, unit = '', digits = 1): [string, string, string] {
    return [label, display(point.current,unit,digits), display(point.usual,unit)];
}

function ComparisonBars({ point }: { point: Measured }) {
    if (point.current === null || point.usual === null) return null;
    const scale = Math.max(point.current, point.usual, 1);
    return <div className="mt-2 grid max-w-sm gap-1" aria-hidden="true">
        <span className="block h-2 rounded-r-sm bg-accent" style={{width: `${100 * point.current / scale}%`}} />
        <span className="block h-2 rounded-r-sm bg-muted" style={{width: `${100 * point.usual / scale}%`}} />
    </div>;
}

function WeekNotes({ data }: { data: Signals }) {
    const { strain, recovery, trained, red, slept, highLoad, lowRecovery } = data;
    return <>
        <Readout title="This week vs your usual" note={`Week of ${data.start}, through ${data.end}, the latest recorded recovery. Usual is the average for the same recorded weekdays in the preceding four weeks; at least two comparable weeks are needed.`}>
            <Measures headers={['Measure','This week','Usual']} rows={[
                weekRow('Morning recovery',recovery,'%'), weekRow('Total strain',strain),
                weekRow('Training days',trained,'',0), weekRow('Hours slept',slept,' h'),
                weekRow('Red mornings',red,'',0),
            ]} />
            <p className="mt-3 text-sm text-muted">Red is morning recovery below 34%. Strain adds up through the day. Training days count logged workouts by UTC start date; sleep is time asleep on the night ending that morning.</p>
            {slept.current === null && <p className="mt-2 text-sm text-muted">No sleep duration readings for this period.</p>}
            <p className="mt-2 text-sm text-muted">{strain.days} strain days and {recovery.days} recovery mornings this week. Usual uses {strain.weeks} comparable strain weeks and {recovery.weeks} comparable recovery weeks.</p>
        </Readout>
        <Readout title="Rest-week signal" note="Compare load with the preceding four weeks. These flags are reasons to review next week’s plan, not predictions that taking a rest week will improve recovery.">
            <dl className="space-y-4">
                <div><dt className="font-medium">{highLoad === null ? 'Load comparison unavailable' : highLoad ? 'Load above usual' : 'No load spike'}</dt>
                    <dd className="mt-1 text-sm text-muted">{display(strain.current)} total strain vs {display(strain.usual)} usual. A spike here means more than 110% of usual.<ComparisonBars point={strain} /></dd></div>
                <div><dt className="font-medium">{lowRecovery === null ? 'Recovery comparison unavailable' : lowRecovery ? 'Two weeks below usual recovery' : 'No two-week recovery dip'}</dt>
                    <dd className="mt-1 text-sm text-muted">{display(recovery.current,'%')} morning recovery vs {display(recovery.usual,'%')} usual. A dip needs two consecutive weeks below their own four-week comparisons, through the same weekday.<ComparisonBars point={recovery} /></dd></div>
            </dl>
        </Readout>
    </>;
}

function morningWindow(value: number | null, days: number, window: number, unit: string) {
    return value === null ? `${days}/${window} mornings` : display(value, unit);
}

function MorningNotes({ data }: { data: Signals }) {
    const { windows, flag } = data.stress;
    return <>
        <Readout title="HRV and resting heart rate" note="WHOOP measures these during sleep and reports them with morning recovery, before that day’s strain. The last seven mornings are compared with the 30 mornings ending on the same date. A missing morning leaves that window unavailable.">
            {data.hasVitals ? <Measures headers={['Measure','7 days','30 days']} rows={data.morning.map((v,i) =>
                [i ? 'Resting heart rate' : 'HRV', morningWindow(v.recent, v.recentDays, 7, i ? ' bpm' : ' ms'),
                    morningWindow(v.baseline, v.baselineDays, 30, i ? ' bpm' : ' ms')])} />
                : <p className="text-muted">HRV and resting heart rate history is not connected.</p>}
        </Readout>
        <Readout title="Long-stress check" note="Through each Sunday morning, compare the week’s average recovery with the trailing 30-day HRV average. Three consecutive weekly declines alongside green weekly recovery (67% or higher) flag a pattern, not a diagnosis or its cause.">
            <p className="font-medium">{!data.hasHrv ? 'Cannot check this pattern without daily HRV history.'
                : flag === null ? 'Not enough consecutive morning readings.'
                : flag ? 'Falling HRV alongside green recovery' : 'No sustained divergence'}</p>
            {data.hasHrv && <div className="mt-3"><Measures headers={['Week ending','30-day HRV','Recovery']} rows={windows.map(w =>
                [w.end,display(w.hrv,' ms'),display(w.recovery,'%')])} /></div>}
        </Readout>
    </>;
}

export function WeeklySignals({ data }: { data: Signals | null }) {
    return <section aria-label="Week in context">
        <h2 className="title-lg">Week in context</h2>
        <p className="body-muted mt-3 max-w-2xl">Source: recorded WHOOP measurements. Morning readings can precede a training decision; later strain cannot explain an earlier reading.</p>
        {data ? <div className="mt-6 grid gap-x-12 gap-y-10 md:grid-cols-2">
            <WeekNotes data={data} /><MorningNotes data={data} />
        </div> : <p className="mt-4 text-muted">No dated recovery measurements to compare.</p>}
    </section>;
}
