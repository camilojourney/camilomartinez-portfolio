'use client';

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { ChartYearPicker } from './ChartYearPicker';

interface ActivityHeatmapProps {
    data: Array<{
        formatted_date: string;
        strain: number | string;
    }>;
    /** Shown under the calendar, inside the same card. */
    children?: ReactNode;
}

interface DayData {
    date: string;
    strain: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PALETTES = ['green', 'blue', 'purple'] as const;
/** A day moves one tone lighter at each of these strain values. */
const TONE_STEPS = [3, 6, 8, 10, 12, 14, 16, 18, 20];
const LEGEND: ReadonlyArray<[strain: number, range: string]> = [
    [0, '0'], [1, '1-2'], [3, '3-5'], [6, '6-7'], [8, '8-9'], [10, '10-11'],
    [12, '12-13'], [14, '14-15'], [16, '16-17'], [18, '18-19'], [20, '20-21'],
];
const EMPTY_DAY: DayData = { date: '', strain: 0 };
const MEASURED_WEEK_DAYS = 5;

const yearOf = (date: string) => new Date(`${date}T00:00:00`).getFullYear();
const pad = (value: number) => String(value).padStart(2, '0');
const dateKey = (day: Date) => `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
const toneLevel = (strain: number) => TONE_STEPS.filter(step => strain >= step).length;

function strainLabel(strain: number): string {
    if (strain === 0) return 'No Activity';
    const names = ['Recovery Day', 'Rest Day', 'Light Activity', 'Moderate Activity', 'Good Training', 'Solid Training',
        'High Training', 'Very High Training', 'Elite Performance', 'Exceptional Performance'];
    return names[toneLevel(strain)]!;
}

/** One entry per recorded date of the year, in date order. */
function recordedDays(data: ActivityHeatmapProps['data'], year: number): DayData[] {
    const strainByDate = new Map<string, number>();
    for (const cycle of data) {
        if (yearOf(cycle.formatted_date) !== year) continue;
        const strain = typeof cycle.strain === 'number' ? cycle.strain : parseFloat(cycle.strain) || 0;
        strainByDate.set(cycle.formatted_date, (strainByDate.get(cycle.formatted_date) ?? 0) + strain);
    }
    return [...strainByDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, strain]) => ({ date, strain }));
}

/** Sunday-to-Saturday columns from the first to the last recorded week. Days outside the record are blank. */
function calendarWeeks(days: DayData[], year: number): DayData[][] {
    const first = days[0]?.date, last = days[days.length - 1]?.date;
    if (!first || !last) return [];
    const byDate = new Map(days.map(day => [day.date, day]));
    const start = new Date(year, 0, 1);
    start.setDate(start.getDate() - start.getDay());
    const end = new Date(year, 11, 31);
    end.setDate(end.getDate() + (6 - end.getDay()));
    const weeks: DayData[][] = [];
    for (const day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
        const date = dateKey(day);
        const recorded = date >= first && date <= last && day.getFullYear() === year;
        if (day.getDay() === 0) weeks.push([]);
        weeks[weeks.length - 1]!.push(byDate.get(date) ?? (recorded ? { date, strain: 0 } : EMPTY_DAY));
    }
    const used = weeks.map(week => week.some(day => day.date));
    return weeks.slice(used.indexOf(true), used.lastIndexOf(true) + 1);
}

/** The column each month's name sits over: the middle of the weeks that month covers. */
function monthColumns(weeks: DayData[][]): Map<number, string> {
    const spans = new Map<number, { min: number; max: number }>();
    weeks.forEach((week, column) => {
        for (const day of week) {
            if (!day.date) continue;
            const month = new Date(`${day.date}T00:00:00`).getMonth();
            const span = spans.get(month);
            spans.set(month, span ? { min: Math.min(span.min, column), max: Math.max(span.max, column) } : { min: column, max: column });
        }
    });
    return new Map([...spans].map(([month, span]) => [Math.round((span.min + span.max) / 2), MONTHS[month]!]));
}

function toneProps(strain: number) {
    return strain === 0
        ? { style: { backgroundColor: 'rgb(var(--surface-2))' } }
        : { 'data-fd-heat-tone': '', style: { '--fd-level': toneLevel(strain) } as CSSProperties };
}

export function ActivityHeatmap({ data, children }: ActivityHeatmapProps) {
    const years = [...new Set(data.map(cycle => yearOf(cycle.formatted_date)).filter(Number.isFinite))].sort((a, b) => b - a);
    const [selectedYear, setSelectedYear] = useState(years[0] ?? new Date().getFullYear());
    const [palette, setPalette] = useState<typeof PALETTES[number]>('green');
    const [hovered, setHovered] = useState<{ day: DayData; x: number; y: number } | null>(null);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const card = useRef<HTMLDivElement>(null);
    const scroller = useRef<HTMLDivElement>(null);

    const days = recordedDays(data, selectedYear);
    const weeks = calendarWeeks(days, selectedYear);
    const monthLabels = monthColumns(weeks);
    const active = days.filter(day => day.strain > 0);
    const averageStrain = active.length ? active.reduce((sum, day) => sum + day.strain, 0) / active.length : 0;
    // Calendar weeks (the columns below) with at least five days of recorded strain.
    const measuredWeeks = weeks.filter(week => week.filter(day => day.strain > 0).length >= MEASURED_WEEK_DAYS).length;

    // The calendar opens on the latest weeks.
    useEffect(() => {
        if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
    }, [weeks.length, selectedYear]);

    const onEnter = (day: DayData, event: MouseEvent<HTMLDivElement>) => {
        if (!day.date || !card.current) return;
        const box = card.current.getBoundingClientRect();
        const cell = event.currentTarget.getBoundingClientRect();
        setHovered({ day, x: cell.left - box.left + cell.width / 2, y: cell.top - box.top });
    };

    return (
        <div ref={card} className="panel fd-card relative" data-fd-heatmap data-palette={palette}>
            <div className="fd-card-head-row">
                <div className="fd-card-head">
                    <p className="fd-method-label">Descriptive summary</p>
                    <h3 className="title-sm fd-card-title">Daily strain calendar</h3>
                </div>
                <div className="fd-card-head-controls">
                    <ChartYearPicker label="Heatmap year" options={years.map(year => [year, year] as const)} selected={selectedYear} onSelect={setSelectedYear} />
                    <div className="fd-heat-palette">
                        <span aria-hidden="true" />
                        <select aria-label="Heatmap color palette" title="Heatmap color palette" value={palette}
                            onChange={event => setPalette(PALETTES.find(name => name === event.target.value) ?? 'green')}>
                            <option value="green">Green</option>
                            <option value="blue">Blue</option>
                            <option value="purple">Purple</option>
                        </select>
                    </div>
                </div>
            </div>
            <div className="fd-kpi-strip">
                <div className="fd-kpi-cell">
                    <div className="fd-kpi-val">{active.length}</div>
                    <div className="fd-kpi-lbl">Active Days</div>
                </div>
                <div className="fd-kpi-cell">
                    <div className="fd-kpi-val">{averageStrain.toFixed(1)}</div>
                    <div className="fd-kpi-lbl">Avg Strain</div>
                </div>
                <div className="fd-kpi-cell">
                    <div className="fd-kpi-val">{measuredWeeks}/{weeks.length}</div>
                    <div className="fd-kpi-lbl">Measured Weeks</div>
                    <div className="fd-kpi-sub">≥5 days logged</div>
                </div>
            </div>

            <div ref={scroller} className="fd-heat-scroll" tabIndex={0} aria-label="Activity heatmap">
                <div className="fd-heat-grid">
                    <div className="fd-heat-months">
                        {weeks.map((_, column) => <div key={column}>{monthLabels.get(column) ?? ''}</div>)}
                    </div>
                    <div className="fd-heat-rows">
                        <div className="fd-heat-weekdays">
                            {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((name, index) => <div key={index}>{name}</div>)}
                        </div>
                        <div className="fd-heat-weeks">
                            {weeks.map((week, column) => (
                                <div key={column}>
                                    {week.map((day, row) => {
                                        if (!day.date) return <div key={row} className="fd-heat-cell" />;
                                        const marked = hovered?.day.date === day.date || selectedDate === day.date;
                                        return (
                                            <div key={row} className={`fd-heat-cell rounded-sm cursor-pointer transition-transform hover:scale-125 ${day.strain === 0 ? 'border border-line' : ''} ${marked ? 'ring-2 ring-accent' : ''}`}
                                                title={`${day.date}: strain ${day.strain}`} {...toneProps(day.strain)}
                                                onMouseEnter={event => onEnter(day, event)} onMouseLeave={() => setHovered(null)}
                                                onClick={() => setSelectedDate(current => current === day.date ? null : day.date)} />
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-3 mt-6 text-xs text-muted">
                <span className="font-light">Less</span>
                <div className="flex gap-0.5 relative">
                    {LEGEND.map(([strain, range]) => (
                        <div key={range} className={`w-2.5 h-2.5 rounded-sm cursor-help group ${strain === 0 ? 'border border-muted' : ''}`}
                            title={`${range}: ${strainLabel(strain)}`} {...toneProps(strain)}>
                            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-surface text-ink px-2 py-1 rounded text-xs whitespace-nowrap">
                                {range}: {strainLabel(strain)}
                            </div>
                        </div>
                    ))}
                </div>
                <span className="font-light">More</span>
            </div>

            {children}

            {hovered && (
                <div className="absolute pointer-events-none z-[9999]" style={{ left: hovered.x, top: hovered.y, transform: 'translate(-50%, calc(-100% - 8px))' }}>
                    <div className="bg-surface border border-line rounded-lg p-3 shadow-2xl min-w-[180px] max-w-[220px]">
                        <div className="text-ink text-sm font-medium mb-2">
                            {new Date(`${hovered.day.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                        <div className="border-t border-line pt-2">
                            {hovered.day.strain > 0 ? (
                                <>
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-muted text-sm">Strain:</span>
                                        <span className="text-live text-lg font-bold">{hovered.day.strain.toFixed(1)}</span>
                                    </div>
                                    <div className="text-live text-xs font-medium">{strainLabel(hovered.day.strain)}</div>
                                </>
                            ) : (
                                <div className="text-muted text-sm text-center">No Activity</div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
