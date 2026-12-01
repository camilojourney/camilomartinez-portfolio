'use client';

import { MONTH_NAMES } from './chart-colors';
import type { TrainingMonth } from './training-months';

interface MonthlyTrainingDaysProps {
    data: ReadonlyArray<Pick<TrainingMonth, 'month' | 'trainingDays' | 'daysInMonth'>>;
    selectedYear: number;
}

export function MonthlyTrainingDays({ data, selectedYear }: MonthlyTrainingDaysProps) {
    // Filter data by selected year
    const yearData = data.filter(item => {
        const yearStr = item.month.split('-')[0] ?? '';
        const year = parseInt(yearStr, 10);
        return year === selectedYear;
    });

    // Create full year data with all 12 months
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const fullYearData = months.map((monthName, index) => {
        const monthKey = `${selectedYear}-${String(index + 1).padStart(2, '0')}`;
        const monthData = yearData.find(d => d.month === monthKey);

        // Get days in month for the given year and month
        const daysInMonth = new Date(selectedYear, index + 1, 0).getDate();

        return {
            month: monthName,
            trainingDays: monthData?.trainingDays || 0,
            daysInMonth: monthData?.daysInMonth || daysInMonth
        };
    });

    // Find first and last month with data to trim empty months
    const firstMonthWithData = fullYearData.findIndex(m => m.trainingDays > 0);
    const lastMonthWithData = fullYearData.map(m => m.trainingDays > 0).lastIndexOf(true);

    const visibleData = firstMonthWithData !== -1 && lastMonthWithData !== -1
        ? fullYearData.slice(firstMonthWithData, lastMonthWithData + 1)
        : fullYearData;

    // Calculate chart dimensions
    const chartHeight = 120;
    const barWidth = 32; // Width per month
    const padding = { top: 20, right: 20, bottom: 30, left: 50 };
    const chartWidth = Math.max(700, visibleData.length * (barWidth + 8) + padding.left + padding.right);

    // Get max value for scaling (max days in a month is 31)
    const maxDays = 31;

    // Scale function
    const yScale = (days: number) => {
        return ((maxDays - days) / maxDays) * (chartHeight - padding.top - padding.bottom);
    };

    const firstMonth = MONTH_NAMES[visibleData[0]?.month ?? ''], lastMonth = MONTH_NAMES[visibleData[visibleData.length - 1]?.month ?? ''];

    return (
        <div className="fd-subchart-block">
            <div className="fd-card-head">
                <p className="fd-method-label">Descriptive summary</p>
                <h3 className="title-sm fd-card-title">Monthly Training Days</h3>
                <p className="fd-card-takeaway">How many days per month did I train?</p>
                <p className="fd-card-meta">Only the days I log a workout in the WHOOP app count.</p>
            </div>

            <div className="overflow-x-auto fd-focus-scroll" tabIndex={0} role="region" aria-label="Monthly training days chart">
                <svg role="img" aria-label={`Distinct logged training days per month from ${firstMonth} to ${lastMonth}`}
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto fd-days-svg" preserveAspectRatio="xMidYMid meet">
                    {/* Y-axis */}
                    <line
                        x1={padding.left}
                        y1={padding.top}
                        x2={padding.left}
                        y2={chartHeight - padding.bottom}
                        stroke="rgb(var(--muted))"
                        strokeWidth="2"
                    />

                    {/* X-axis */}
                    <line
                        x1={padding.left}
                        y1={chartHeight - padding.bottom}
                        x2={chartWidth - padding.right}
                        y2={chartHeight - padding.bottom}
                        stroke="rgb(var(--muted))"
                        strokeWidth="2"
                    />

                    {/* Y-axis labels and grid lines */}
                    {[0, 10, 20, 30].map((days) => (
                        <g key={days}>
                            <text
                                x={padding.left - 10}
                                y={padding.top + yScale(days)}
                                textAnchor="end"
                                fill="rgb(var(--muted))"
                                fontSize="var(--type-chart)"
                                dominantBaseline="middle"
                            >
                                {days}
                            </text>
                            <line
                                x1={padding.left}
                                y1={padding.top + yScale(days)}
                                x2={chartWidth - padding.right}
                                y2={padding.top + yScale(days)}
                                stroke="rgb(var(--line))"
                                strokeWidth="1"
                                strokeDasharray="4,4"
                            />
                        </g>
                    ))}

                    {/* Y-axis title */}
                    <text
                        x={15}
                        y={chartHeight / 2}
                        textAnchor="middle"
                        fill="rgb(var(--muted))"
                        fontSize="var(--type-chart)"
                        fontWeight="300"
                        transform={`rotate(-90, 15, ${chartHeight / 2})`}
                    >
                        Training Days
                    </text>

                    {/* Bars */}
                    {visibleData.map((monthData, index) => {
                        const x = padding.left + index * (barWidth + 8) + 4;
                        const barHeight = (chartHeight - padding.top - padding.bottom) * (monthData.trainingDays / maxDays);
                        const y = chartHeight - padding.bottom - barHeight;

                        return (
                            <g key={index}>
                                {/* Bar */}
                                <rect
                                    x={x}
                                    y={y}
                                    width={barWidth}
                                    height={barHeight}
                                    fill="rgb(var(--accent))"
                                    rx="3"
                                    className="cursor-pointer"
                                />

                                {/* Value label on top of bar */}
                                {monthData.trainingDays > 0 && (
                                    <text
                                        x={x + barWidth / 2}
                                        y={y - 5}
                                        textAnchor="middle"
                                        fill="rgb(var(--muted))"
                                        fontSize="var(--type-chart)"
                                        fontWeight="500"
                                    >
                                        {monthData.trainingDays}
                                    </text>
                                )}

                                {/* Month label */}
                                <text
                                    x={x + barWidth / 2}
                                    y={chartHeight - padding.bottom + 15}
                                    textAnchor="middle"
                                    fill="rgb(var(--muted))"
                                    fontSize="var(--type-chart)"
                                >
                                    {monthData.month}
                                </text>
                            </g>
                        );
                    })}

                </svg>
            </div>

            <div className="fd-stats-bar fd-stats-bar-inline">
                <div className="flex items-center gap-2">
                    <span className="fd-sport-dot bg-accent" aria-hidden="true" />
                    <span className="text-muted text-sm">Training Days per Month</span>
                </div>
                <div className="text-muted text-sm font-mono">Max: 31 days</div>
            </div>
        </div>
    );
}
