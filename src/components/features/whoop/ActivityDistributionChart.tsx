'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { ChartYearPicker } from './ChartYearPicker';
import { MONTH_NAMES, SPORT_COLORS } from './chart-colors';
import { MonthlyTrainingDays } from './MonthlyTrainingDays';
import { SPORTS as sports, type Sport, type TrainingMonth } from './training-months';

type YearlyTotals = Record<Sport | `${Sport}Sessions`, number>;
type MonthlyData = YearlyTotals & { name: string };

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const noTotals = (): YearlyTotals => ({ Weightlifting: 0, Running: 0, Boxing: 0, WeightliftingSessions: 0, RunningSessions: 0, BoxingSessions: 0 });

/** Training hours by sport and month, the year's split, and the training days of each month. */
export function ActivityDistributionChart({ months }: { months: TrainingMonth[] }) {
    const availableYears = useMemo(
        () => [...new Set(months.map(month => Number(month.month.slice(0, 4))))].sort((a, b) => b - a),
        [months],
    );
    const [selectedYear, setSelectedYear] = useState(() => availableYears[0] ?? 2026);
    const [hoveredBar, setHoveredBar] = useState<{
        sport: string;
        month: string;
        hours: number;
        sessions: number;
        x: number;
        y: number;
    } | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const monthlyChartScrollRef = useRef<HTMLDivElement>(null);

    // The twelve months of the selected year, and the year's totals
    const processedData = useMemo(() => {
        const monthlyData: MonthlyData[] = MONTH_LABELS.map(name => ({ name, ...noTotals() }));
        const yearlyTotals = noTotals();
        for (const month of months) {
            const monthData = monthlyData[Number(month.month.slice(5, 7)) - 1];
            if (Number(month.month.slice(0, 4)) !== selectedYear || !monthData) continue;
            for (const sport of sports) {
                monthData[sport] = month.hours[sport];
                monthData[`${sport}Sessions`] = month.sessions[sport];
                yearlyTotals[sport] += month.hours[sport];
                yearlyTotals[`${sport}Sessions`] += month.sessions[sport];
            }
        }
        return { monthlyData, yearlyTotals };
    }, [months, selectedYear]);

    const visibleMonthlyData = useMemo(() => {
        if (!processedData.monthlyData.length) return processedData.monthlyData;

        const monthlyTotals = processedData.monthlyData.map(month =>
            month.Weightlifting + month.Running + month.Boxing
        );
        const firstIndex = monthlyTotals.findIndex(total => total > 0);
        let lastIndex = -1;

        for (let i = monthlyTotals.length - 1; i >= 0; i--) {
            const total = monthlyTotals[i];
            if (total !== undefined && total > 0) {
                lastIndex = i;
                break;
            }
        }

        if (firstIndex === -1 || lastIndex === -1) {
            return processedData.monthlyData;
        }

        return processedData.monthlyData.slice(firstIndex, lastIndex + 1);
    }, [processedData.monthlyData]);

    const barChartWidth = 700;
    const barChartHeight = 400;
    const padding = { top: 40, right: 60, bottom: 60, left: 60 };
    const monthsToDisplay = visibleMonthlyData.length || 1;
    const barGroupWidth = (barChartWidth - padding.left - padding.right) / monthsToDisplay;
    const groupPadding = barGroupWidth * 0.2;
    const barWidth = (barGroupWidth - groupPadding) / 3;

    const maxHours = useMemo(() => {
        let max = 0;
        visibleMonthlyData.forEach(month => {
            const monthTotal = month.Weightlifting + month.Running + month.Boxing;
            if (monthTotal > max) max = monthTotal;
        });
        return Math.max(1, Math.ceil(max * 1.2));
    }, [visibleMonthlyData]);

    const yScale = (hours: number) => (barChartHeight - padding.top - padding.bottom) * (1 - hours / maxHours);

    const totalHoursYear = processedData.yearlyTotals.Weightlifting +
        processedData.yearlyTotals.Running +
        processedData.yearlyTotals.Boxing;

    const donutStops = useMemo(() => {
        let start = 0;
        return sports.map(sport => {
            const end = start + (totalHoursYear ? processedData.yearlyTotals[sport] / totalHoursYear * 100 : 0);
            const stop = `${SPORT_COLORS[sport]} ${start}% ${end}%`;
            start = end;
            return stop;
        }).join(', ');
    }, [processedData.yearlyTotals, totalHoursYear]);

    const formatHours = (hours: number) => hours.toFixed(1);
    const firstMonth = MONTH_NAMES[visibleMonthlyData[0]?.name ?? ''], lastMonth = MONTH_NAMES[visibleMonthlyData[visibleMonthlyData.length - 1]?.name ?? ''];

    useEffect(() => {
        if (!monthlyChartScrollRef.current) return;
        const container = monthlyChartScrollRef.current;
        const maxScrollLeft = container.scrollWidth - container.clientWidth;
        if (maxScrollLeft > 0) {
            container.scrollLeft = maxScrollLeft;
        }
    }, [visibleMonthlyData.length]);

    if (months.length === 0) {
        return (
            <div className="panel fd-card fd-section-body text-center">
                <h3 className="title-sm fd-card-title">No Activity Data Yet</h3>
                <p className="fd-card-takeaway">
                    Your workout distribution will appear here once you have some weightlifting, running, or boxing activities recorded.
                </p>
            </div>
        );
    }

    return (
        <div ref={containerRef} className="panel fd-card fd-section-body relative">
            <div className="fd-training-topbar">
                <ChartYearPicker label="Training analytics year" options={availableYears.map(year => [year, year] as const)} selected={selectedYear} onSelect={setSelectedYear} />
            </div>

            <div className="fd-training-layout">
                <div className="fd-training-pane">
                    <div className="fd-card-head">
                        <p className="fd-method-label">Descriptive summary</p>
                        <h3 className="title-sm fd-card-title">Monthly Training Hours</h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 mb-3">
                        {sports.map(sport => (
                            <div key={sport} className="flex items-center gap-2">
                                <span className="fd-sport-dot" style={{ backgroundColor: SPORT_COLORS[sport] }} aria-hidden="true" />
                                <span className="text-ink text-sm">{sport}</span>
                            </div>
                        ))}
                    </div>

                    <div ref={monthlyChartScrollRef} className="overflow-x-auto fd-focus-scroll" tabIndex={0} role="region" aria-label="Monthly training hours by sport">
                        <svg role="img" aria-label={`Monthly training hours grouped by Weightlifting, Running, and Boxing from ${firstMonth} to ${lastMonth}`}
                            viewBox={`0 0 ${barChartWidth} ${barChartHeight}`} preserveAspectRatio="xMidYMid meet" className="w-full h-auto fd-bar-svg">
                            <g aria-hidden="true">
                                {[maxHours / 4, maxHours / 2, maxHours * 3 / 4, maxHours].map(hours => (
                                    <line key={hours} x1={padding.left} y1={padding.top + yScale(hours)} x2={barChartWidth - padding.right} y2={padding.top + yScale(hours)}
                                        stroke="rgb(var(--line))" strokeWidth="1" strokeDasharray="3,3" />
                                ))}
                            </g>
                            <line x1={padding.left} y1={barChartHeight - padding.bottom} x2={barChartWidth - padding.right} y2={barChartHeight - padding.bottom} stroke="rgb(var(--muted))" strokeWidth="2" />
                            <line x1={padding.left} y1={padding.top} x2={padding.left} y2={barChartHeight - padding.bottom} stroke="rgb(var(--muted))" strokeWidth="2" />

                            {[0, maxHours / 4, maxHours / 2, maxHours * 3 / 4, maxHours].map((hours, i) => (
                                <g key={i}>
                                    <text x={padding.left - 10} y={padding.top + yScale(hours)} textAnchor="end" fill="rgb(var(--muted))" fontSize="var(--type-chart)" dominantBaseline="middle">
                                        {Math.round(hours)}h
                                    </text>
                                    <line x1={padding.left - 5} y1={padding.top + yScale(hours)} x2={padding.left} y2={padding.top + yScale(hours)} stroke="rgb(var(--muted))" strokeWidth="1" />
                                </g>
                            ))}

                            {visibleMonthlyData.map((month, i) => (
                                <text key={i} x={padding.left + i * barGroupWidth + barGroupWidth / 2} y={barChartHeight - padding.bottom + 20} textAnchor="middle" fill="rgb(var(--muted))" fontSize="var(--type-chart)">
                                    {month.name}
                                </text>
                            ))}

                            <text x={20} y={barChartHeight / 2} textAnchor="middle" fill="rgb(var(--muted))" fontSize="var(--type-chart)" fontWeight="300" transform={`rotate(-90, 20, ${barChartHeight / 2})`}>
                                Hours
                            </text>

                            {visibleMonthlyData.map((month, monthIndex) => {
                                const groupXStart = padding.left + monthIndex * barGroupWidth + groupPadding / 2;

                                return (
                                    <g key={monthIndex} className="bar-group">
                                        {sports.map((sport, index) => (
                                            <rect key={sport} x={groupXStart + index * barWidth}
                                                y={padding.top + yScale(month[sport])} width={barWidth}
                                                height={barChartHeight - padding.bottom - padding.top - yScale(month[sport])}
                                                fill={SPORT_COLORS[sport]} className="bar-anim cursor-pointer" rx="2"
                                                style={{ animationDelay: `${(monthIndex + index) * 50}ms` }}
                                                onMouseEnter={event => {
                                                    const container = containerRef.current?.getBoundingClientRect();
                                                    if (!container) return;
                                                    const bar = event.currentTarget.getBoundingClientRect();
                                                    setHoveredBar({
                                                        sport, month: month.name, hours: month[sport], sessions: month[`${sport}Sessions`],
                                                        x: bar.left - container.left + bar.width / 2, y: bar.top - container.top,
                                                    });
                                                }}
                                                onMouseLeave={() => setHoveredBar(null)}
                                            />
                                        ))}
                                    </g>
                                );
                            })}
                        </svg>
                    </div>
                </div>

                <div className="fd-training-pane fd-training-donut-pane">
                    <div className="fd-card-head">
                        <p className="fd-method-label">Descriptive summary</p>
                        <h3 className="title-sm fd-card-title">Yearly Distribution</h3>
                    </div>

                    <div className="flex flex-col items-center">
                        <div className="fd-donut-wrap">
                            <div className="fd-donut-stage">
                                <div className="fd-donut-ring" role="img"
                                    aria-label={`Yearly distribution of ${formatHours(totalHoursYear)} logged hours: ${sports.map(sport => `${sport} ${formatHours(processedData.yearlyTotals[sport])} hours`).join(', ')}`}
                                    style={{ background: `conic-gradient(from 0deg, ${donutStops})` }} />
                                <div className="fd-donut-hole" />
                                <div className="fd-donut-center">
                                    <span className="fd-donut-kicker">TOTAL</span>
                                    <span className="fd-donut-val">{formatHours(totalHoursYear)}</span>
                                    <span className="fd-donut-kicker">HOURS</span>
                                </div>
                            </div>
                        </div>

                        <div className="fd-sport-list">
                            {sports.map(sport => (
                                <div key={sport} className="fd-sport-row">
                                    <div className="flex items-center gap-2.5 flex-1">
                                        <span className="fd-sport-dot" style={{ backgroundColor: SPORT_COLORS[sport] }} aria-hidden="true" />
                                        <span className="text-ink text-sm">{sport}</span>
                                    </div>
                                    <div className="fd-sport-num">
                                        <span className="text-ink text-sm font-medium">{formatHours(processedData.yearlyTotals[sport])}h</span>
                                        <span className="text-muted text-xs">{processedData.yearlyTotals[`${sport}Sessions`]} sessions</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Tooltip */}
            {hoveredBar && (
                <div
                    className="absolute pointer-events-none z-[10000]"
                    style={{
                        left: hoveredBar.x,
                        top: hoveredBar.y,
                        transform: 'translate(-50%, calc(-100% - 12px))'
                    }}
                >
                    <div className="bg-surface border border-line-strong rounded-lg p-3 shadow-2xl min-w-[200px]">
                        <div className="text-ink text-sm font-semibold mb-2">
                            {hoveredBar.month} - {hoveredBar.sport}
                        </div>
                        <div className="border-t pt-2 space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="text-muted text-xs">Total Hours:</span>
                                <span className="text-ink text-base font-bold">
                                    {hoveredBar.hours.toFixed(1)}h
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted text-xs">Sessions:</span>
                                <span className="text-ink text-base font-bold">
                                    {hoveredBar.sessions}
                                </span>
                            </div>
                            {hoveredBar.sessions > 0 && (
                                <div className="flex items-center justify-between border-t pt-1 mt-1">
                                    <span className="text-muted text-xs">Avg per session:</span>
                                    <span className="text-ink text-sm font-semibold">
                                        {(hoveredBar.hours / hoveredBar.sessions).toFixed(1)}h
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <MonthlyTrainingDays data={months} selectedYear={selectedYear} />
        </div>
    );
}
