'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { weekStartOn } from '@/lib/services/weekly-habits';

interface WeeklyAccountabilityData {
    weekStart: string;
    weekEnd: string;
    trainingDays: number;
    meditationSessions: number;
    avgWakeTime: string;
    wakeTimeStdDev: number;
    avgWorkoutStartTime: string;
    workoutStartStdDev: number;
    avgSleepStartTime: string;
    sleepStartStdDev: number;
}

interface WeeklyAccountabilityMetricsProps {
    data: WeeklyAccountabilityData[];
    selectedYear?: number;
    showCards?: boolean;  // Show summary cards (default: true)
    showTable?: boolean;  // Show progress table (default: true)
}

function selectLastWeek(data: WeeklyAccountabilityData[], now: Date) {
    const previousWeek = new Date(now);
    previousWeek.setUTCDate(previousWeek.getUTCDate() - 7);
    const start = weekStartOn(previousWeek);
    return data.find(week => week.weekStart === start);
}

function formatCount(count: number | undefined, unit: string) {
    if (count === undefined) return 'N/A';
    return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

function roundedAverage(values: number[]) {
    if (values.length === 0) return 0;
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function summarizeMetrics(weeks: WeeklyAccountabilityData[]) {
    return {
        trainingDays: roundedAverage(weeks.map(week => week.trainingDays)),
        meditationSessions: roundedAverage(weeks.map(week => week.meditationSessions)),
        wakeTimeStdDev: roundedAverage(weeks.map(week => week.wakeTimeStdDev).filter(value => value > 0)),
        workoutStartStdDev: roundedAverage(weeks.map(week => week.workoutStartStdDev).filter(value => value > 0)),
        sleepStartStdDev: roundedAverage(weeks.map(week => week.sleepStartStdDev).filter(value => value > 0)),
    };
}

function summarizeYear(weeks: WeeklyAccountabilityData[]) {
    return weeks.length ? { ...summarizeMetrics(weeks), totalWeeks: weeks.length } : null;
}

function summarizeMonths(yearData: WeeklyAccountabilityData[]) {
    return yearData.length > 0 ? (() => {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthlyData: { [key: number]: WeeklyAccountabilityData[] } = {};

        // Group weeks by month
        yearData.forEach(week => {
            const date = new Date(week.weekStart);
            const month = date.getMonth(); // 0-11
            const bucket = monthlyData[month] ?? (monthlyData[month] = []);
            bucket.push(week);
        });

        // Calculate averages for each month
        return Object.keys(monthlyData)
            .map(monthKey => {
                const month = parseInt(monthKey);
                const weeks = monthlyData[month] ?? [];
                return {
                    month: months[month] ?? String(month),
                    ...summarizeMetrics(weeks),
                    weekCount: weeks.length
                };
            })
            .sort((a, b) => months.indexOf(a.month) - months.indexOf(b.month));
    })() : null;
}

// Date-only values must not shift with the browser's time zone.
function formatWeekLabel(weekStart: string, weekEnd: string) {
    // Parse YYYY-MM-DD format directly to avoid UTC timezone shift
    const parseLocalDate = (dateStr: string) => {
        const datePart = dateStr.split('T')[0] ?? dateStr;
        const parts = datePart.split('-').map(Number);
        return {
            year: parts[0] ?? 2024,
            month: parts[1] ?? 1,
            day: parts[2] ?? 1
        };
    };

    const start = parseLocalDate(weekStart);
    const end = parseLocalDate(weekEnd);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthStart = months[start.month - 1] ?? 'Jan';
    const monthEnd = months[end.month - 1] ?? 'Jan';

    if (monthStart === monthEnd) {
        return `${monthStart} ${start.day}-${end.day}`;
    }
    return `${monthStart} ${start.day}-${monthEnd} ${end.day}`;
}

type YearSummary = ReturnType<typeof summarizeYear>;

function summaryCardValues(metrics: ReturnType<typeof summarizeMetrics> | null | undefined, periodLabel: string) {
    const { trainingDays, meditationSessions, wakeTimeStdDev, workoutStartStdDev, sleepStartStdDev } = metrics ?? {};
    const variability = (value: number | undefined, missing = '≤1 data point') => ({
        value: value ? `±${Math.round(value)} min` : 'N/A',
        note: value === 0 ? missing : periodLabel,
    });
    return [
        { title: 'Training', icon: '💪', description: 'Building strength', value: formatCount(trainingDays, 'day'), note: periodLabel, color: 'text-warn' },
        { title: 'Meditation', icon: '🧘', description: 'Sessions logged', value: formatCount(meditationSessions, 'session'), note: periodLabel, color: 'text-ink' },
        { title: 'Wake', icon: '☀️', description: 'Wake time variability', ...variability(wakeTimeStdDev), color: 'text-ink' },
        { title: 'Workout', icon: '🏃', description: 'Start-time variability', ...variability(workoutStartStdDev, '≤1 workout'), color: 'text-live' },
        { title: 'Sleep', icon: '🌙', description: 'Bedtime variability', ...variability(sleepStartStdDev), color: 'text-ink' },
    ];
}

function SummaryCards({ data, now, selectedYear, isCompletedYear, yearlyAverages }: {
    data: WeeklyAccountabilityData[];
    now: Date;
    selectedYear: number;
    isCompletedYear: boolean;
    yearlyAverages: YearSummary;
}) {
    const lastWeek = selectLastWeek(data, now);
    const displayData = isCompletedYear ? yearlyAverages : lastWeek;
    const periodLabel = isCompletedYear ? `${selectedYear} Average (${yearlyAverages?.totalWeeks ?? 0} weeks)` : 'Last week';
    const cards = summaryCardValues(displayData, periodLabel);
    const lastWeekDateRange = lastWeek
        ? formatWeekLabel(lastWeek.weekStart, lastWeek.weekEnd)
        : 'No data for last week';

    return (
        <>
        {/* Header with "Past Week" title and date range */}
        <div className="text-center mb-6">
            <h3 className="text-2xl font-bold text-ink mb-2">
                {isCompletedYear ? `${selectedYear} Summary` : 'Past Week Summary'}
            </h3>
            {!isCompletedYear && (
                <p className="text-muted text-lg">
                    {lastWeekDateRange}
                </p>
            )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {cards.map(({ title, icon, description, value, note, color }) => (
                <Card key={title} className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-2xl" aria-hidden="true">{icon}</span>
                        <h3 className="text-sm font-semibold text-ink">{title}</h3>
                    </div>
                    <p className="text-muted text-xs mb-2">{description}</p>
                    <div className={`text-2xl font-bold ${color}`}>{value}</div>
                    <p className="text-muted text-xs mt-1">{note}</p>
                </Card>
            ))}
        </div>
        </>
    );
}

function ProgressTable({ yearData, selectedYear, isCompletedYear, yearlyAverages }: {
    yearData: WeeklyAccountabilityData[];
    selectedYear: number;
    isCompletedYear: boolean;
    yearlyAverages: YearSummary;
}) {
    const monthlyAverages = summarizeMonths(yearData);

    return (
        <Card className="p-6 bg-surface-2 border-line mx-auto max-w-5xl">
            <h3 className="text-xl font-semibold text-ink mb-6 text-center">
                {isCompletedYear ? `${selectedYear} Year Summary` : `Weekly Progress Tracker - ${selectedYear}`}
            </h3>

            {/* For all years, show yearly average row */}
            {yearlyAverages && (
                <>
                    <div className="overflow-x-auto flex justify-center">
                        <table className="text-sm">
                            <thead>
                                <tr className="border-b border-line">
                                    <th className="text-left py-3 px-4 text-ink font-medium w-32">Period</th>
                                    <th className="text-center py-3 px-4 text-ink font-medium w-24">Training<br />Days</th>
                                    <th className="text-center py-3 px-4 text-ink font-medium w-24">Meditation<br />Sessions</th>
                                    <th className="text-center py-3 px-4 text-ink font-medium w-28">Wake<br />Stability</th>
                                    <th className="text-center py-3 px-4 text-ink font-medium w-28">Workout<br />Consistency</th>
                                    <th className="text-center py-3 px-4 text-ink font-medium w-28">Sleep<br />Consistency</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-b border-line">
                                    <td className="py-3 px-4 text-ink font-semibold">
                                        {isCompletedYear ? 'Year Average' : 'Year to Date'}
                                        <span className="ml-2 text-warn text-xs">({yearlyAverages.totalWeeks} weeks)</span>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                        <span className="font-semibold text-ink">
                                            {yearlyAverages.trainingDays} {yearlyAverages.trainingDays === 1 ? 'day' : 'days'}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                        <span className="font-semibold text-ink">
                                            {yearlyAverages.meditationSessions}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                        <span className="font-semibold text-ink">
                                            {yearlyAverages.wakeTimeStdDev === 0 ? 'N/A' : `±${yearlyAverages.wakeTimeStdDev} min`}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                        <span className="font-semibold text-live">
                                            {yearlyAverages.workoutStartStdDev === 0 ? 'N/A' : `±${yearlyAverages.workoutStartStdDev} min`}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                        <span className="font-semibold text-ink">
                                            {yearlyAverages.sleepStartStdDev === 0 ? 'N/A' : `±${yearlyAverages.sleepStartStdDev} min`}
                                        </span>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {/* Monthly Breakdown */}
                    {(monthlyAverages?.length ?? 0) > 0 && (
                        <details className="mt-6">
                            <summary className="cursor-pointer text-center text-muted hover:text-ink transition-colors py-2">
                                Show monthly breakdown ▼
                            </summary>
                            <div className="mt-4 overflow-x-auto flex justify-center">
                                <table className="text-sm">
                                    <thead>
                                        <tr className="border-b border-line">
                                            <th className="text-left py-2 px-4 text-muted font-medium text-xs">Month</th>
                                            <th className="text-center py-2 px-4 text-muted font-medium text-xs">Training<br />(avg)</th>
                                            <th className="text-center py-2 px-4 text-muted font-medium text-xs">Meditation<br />(avg)</th>
                                            <th className="text-center py-2 px-4 text-muted font-medium text-xs">Wake<br />(avg)</th>
                                            <th className="text-center py-2 px-4 text-muted font-medium text-xs">Workout<br />(avg)</th>
                                            <th className="text-center py-2 px-4 text-muted font-medium text-xs">Sleep<br />(avg)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {monthlyAverages!.map((month) => (
                                            <tr key={month.month} className="border-b border-line hover:bg-surface-2 transition-colors">
                                                <td className="py-2 px-4 text-muted font-medium text-sm">
                                                    {month.month}
                                                    <span className="ml-2 text-muted text-xs">({month.weekCount}w)</span>
                                                </td>
                                                <td className="py-2 px-4 text-center">
                                                    <span className="text-muted text-sm">
                                                        {month.trainingDays} {month.trainingDays === 1 ? 'day' : 'days'}
                                                    </span>
                                                </td>
                                                <td className="py-2 px-4 text-center">
                                                    <span className="text-muted text-sm">{month.meditationSessions}</span>
                                                </td>
                                                <td className="py-2 px-4 text-center">
                                                    <span className="text-ink text-sm">
                                                        {month.wakeTimeStdDev === 0 ? 'N/A' : `±${month.wakeTimeStdDev} min`}
                                                    </span>
                                                </td>
                                                <td className="py-2 px-4 text-center">
                                                    <span className="text-live text-sm">
                                                        {month.workoutStartStdDev === 0 ? 'N/A' : `±${month.workoutStartStdDev} min`}
                                                    </span>
                                                </td>
                                                <td className="py-2 px-4 text-center">
                                                    <span className="text-ink text-sm">
                                                        {month.sleepStartStdDev === 0 ? 'N/A' : `±${month.sleepStartStdDev} min`}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                        <tr className="border-t-2 border-line">
                                            <td className="py-2 px-4 text-ink font-semibold text-sm">
                                                Year Total
                                            </td>
                                            <td className="py-2 px-4 text-center">
                                                <span className="text-ink font-semibold text-sm">
                                                    {yearData.reduce((sum, w) => sum + w.trainingDays, 0)} days
                                                </span>
                                            </td>
                                            <td className="py-2 px-4 text-center">
                                                <span className="text-ink font-semibold text-sm">
                                                    {yearData.reduce((sum, w) => sum + w.meditationSessions, 0)} sessions
                                                </span>
                                            </td>
                                            <td className="py-2 px-4 text-center">
                                                <span className="text-muted text-xs">—</span>
                                            </td>
                                            <td className="py-2 px-4 text-center">
                                                <span className="text-muted text-xs">—</span>
                                            </td>
                                            <td className="py-2 px-4 text-center">
                                                <span className="text-muted text-xs">—</span>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </details>
                    )}
                </>
            )}

        </Card>
    );
}

export function WeeklyAccountabilityMetrics({ data, selectedYear = 2026, showCards = true, showTable = true }: WeeklyAccountabilityMetricsProps) {
    const yearData = data.filter(week => new Date(week.weekStart).getFullYear() === selectedYear);
    const yearlyAverages = summarizeYear(yearData);
    const now = new Date();
    const isCompletedYear = selectedYear < now.getUTCFullYear();

    return (
        <div className="space-y-6">
            {showCards && <SummaryCards {...{ data, now, selectedYear, isCompletedYear, yearlyAverages }} />}
            {showTable && <ProgressTable {...{ yearData, selectedYear, isCompletedYear, yearlyAverages }} />}
        </div>
    );
}
