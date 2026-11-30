'use client';

import { useState, type PointerEvent } from 'react';
import { CHART_WIDTH, barPath, chartLayout, smoothPath, tickIndexes, weekAt, type ChartLayout } from './habit-chart';
import { formatDay, formatLevel, type Habit, type WeeklyHabits } from './habit-stats';

interface HabitChartProps {
    habit: Habit;
    /** The weeks to draw, oldest first. */
    weeks: WeeklyHabits[];
    /** The average to mark with a dashed line; none when missing. */
    mean: number | null;
    /** What the chart shows, read out in place of the drawing. */
    label: string;
    /** What a week's value is called in the box under the pointer. */
    valueName: string;
}

const tickLabel = (habit: Habit, value: number) => (habit.kind === 'spread' ? `±${value}m` : String(value));

function averageLabel(habit: Habit, mean: number): string {
    if (habit.kind === 'spread') return `avg ±${Math.round(mean)}m`;
    return `avg ${mean.toFixed(1)}${habit.unit === 'day' ? ' d' : ''}`;
}

/** The grid, the two axis lines, the value steps on the left and the named weeks underneath. */
function Axes({ habit, layout, weeks }: { habit: Habit; layout: ChartLayout; weeks: WeeklyHabits[] }) {
    const { left, right, top, bottom, xs, y, yTicks } = layout;
    // A week above the usual ceiling lifts the plot: rule its top off, unless the highest step already sits there.
    const highest = yTicks[yTicks.length - 1];
    const open = highest !== undefined && y(highest) - top >= 12;
    return (
        <>
            <g className="hb-grid">
                {yTicks.map(tick => <line key={tick} x1={left} x2={right} y1={y(tick)} y2={y(tick)} />)}
                {open && <line x1={left} x2={right} y1={top} y2={top} />}
            </g>
            <line className="hb-axis-line" x1={left} x2={right} y1={bottom} y2={bottom} />
            <line className="hb-axis-line" x1={left} x2={left} y1={top} y2={bottom} />
            {yTicks.map(tick => (
                <g key={tick}>
                    <line className="hb-tick-line" x1={left - 6} x2={left} y1={y(tick)} y2={y(tick)} />
                    <text className="hb-tick" x={left - 8} y={y(tick)} dy="0.355em" textAnchor="end">{tickLabel(habit, tick)}</text>
                </g>
            ))}
            {tickIndexes(weeks.length).map(index => {
                const x = xs[index] ?? left;
                return (
                    <g key={index}>
                        <line className="hb-tick-line" x1={x} x2={x} y1={bottom} y2={bottom + 6} />
                        <text className="hb-tick hb-tick-week" x={x} y={bottom + 13} dy="0.35em" textAnchor="end"
                            transform={`rotate(-35 ${x} ${bottom + 13})`}>
                            {formatDay(weeks[index]?.weekStart ?? '')}
                        </text>
                    </g>
                );
            })}
        </>
    );
}

/** A bar per week for a spread; a line, its fill and a dot per week for a count. Weeks without a value draw nothing. */
function Marks({ habit, layout, values, active }: {
    habit: Habit; layout: ChartLayout; values: (number | null)[]; active: number | null;
}) {
    const { bottom, xs, y, barWidth } = layout;
    const points = xs.flatMap((x, index) => {
        const value = values[index];
        return value === null || value === undefined ? [] : [{ x, y: y(value), index }];
    });
    if (habit.kind === 'spread') {
        return points.map(bar => (
            <path key={bar.index} className="hb-bar" data-active={bar.index === active || undefined}
                d={barPath(bar.x - barWidth / 2, bar.y, barWidth, bottom)} />
        ));
    }
    const line = smoothPath(points.map(point => [point.x, point.y] as const));
    const first = points[0];
    const last = points[points.length - 1];
    return (
        <>
            {first && last && first !== last && <path className="hb-area-fill" d={`${line}L${last.x},${bottom}L${first.x},${bottom}Z`} />}
            <path className="hb-line" d={line} />
            {points.map(dot => (
                <circle key={dot.index} className="hb-dot" data-active={dot.index === active || undefined} cx={dot.x} cy={dot.y} r="4.3" />
            ))}
        </>
    );
}

/** The average as a dashed line with its value on a plate at the right end. */
function AverageMark({ habit, layout, mean }: { habit: Habit; layout: ChartLayout; mean: number }) {
    const { left, right, top } = layout;
    const lineY = layout.y(mean);
    const text = averageLabel(habit, mean);
    // The label sits above the dashed line, or below it when the line is at the top of the plot.
    const textY = lineY - 6 < top + 12 ? lineY + 15 : lineY - 6;
    // Monospace digits: each character of the 11.5px label is 6.9 wide.
    const width = Math.ceil(text.length * 6.9);
    return (
        <g>
            <line className="hb-avg-line" x1={left} x2={right} y1={lineY} y2={lineY} />
            <rect className="hb-avg-plate" x={right - 7 - width} y={Math.round(textY - 11)} width={width + 6} height="15" rx="2" />
            <text className="hb-avg-label" x={right - 4} y={textY} textAnchor="end">{text}</text>
        </g>
    );
}

/** One habit, week by week: bars for a spread, a line for a count, with the average dashed across. */
export function HabitChart({ habit, weeks, mean, label, valueName }: HabitChartProps) {
    const [active, setActive] = useState<number | null>(null);
    const values = weeks.map(habit.read);
    const layout = chartLayout(habit, values);
    const spread = habit.kind === 'spread';

    const point = (event: PointerEvent<SVGSVGElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        setActive(box.width ? weekAt(layout, ((event.clientX - box.left) / box.width) * CHART_WIDTH) : null);
    };
    const shown = active === null ? undefined : weeks[active];
    // How far across the chart the pointed week sits, in percent: the box opens on the roomier side.
    const share = ((active === null ? 0 : layout.xs[active] ?? 0) / CHART_WIDTH) * 100;

    return (
        <div className="hb-chart-stage">
            <svg
                className="hb-chart"
                viewBox={`0 0 ${CHART_WIDTH} ${layout.height}`}
                role="img"
                aria-label={label}
                onPointerMove={point}
                onPointerDown={point}
                // A finger lifts as soon as it taps: keep the tapped week's box up until the next tap.
                onPointerLeave={event => { if (event.pointerType === 'mouse') setActive(null); }}
            >
                <Axes habit={habit} layout={layout} weeks={weeks} />
                <Marks habit={habit} layout={layout} values={values} active={active} />
                {mean !== null && <AverageMark habit={habit} layout={layout} mean={mean} />}
            </svg>
            {shown && (
                <div className="hb-tip" aria-hidden="true"
                    style={share > 50 ? { right: `calc(${100 - share}% + 0.6rem)` } : { left: `calc(${share}% + 0.6rem)` }}>
                    <p className="hb-tip-week">Week of {formatDay(shown.weekStart, !spread)}</p>
                    <p>{valueName}: <strong>{spread ? formatLevel(habit, habit.read(shown)) : habit.read(shown)}</strong></p>
                </div>
            )}
        </div>
    );
}
