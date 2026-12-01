'use client';

import { useState } from 'react';
import { axisScale, type HardDaySpacing, type SpacingArm, type SpacingSequence } from './hard-day-spacing';

type Field = 'hrvMs' | 'restingBpm';

// Each chart is drawn in a 500 x 285 box with three stages across.
const LEFT = 54, RIGHT = 474, TOP = 26, BOTTOM = 237;
const STAGE_X = [0.14, 0.5, 0.86].map(share => LEFT + (RIGHT - LEFT) * share);
const STAGES = ['Pre-event', 'After day 1 (hard)', 'After day 2'];
const HINT = 'Hover or tap any group mean node or individual sequence dot to inspect pre, day-1, and day-2 readings.';

const ARM_STYLE = {
    easy: { short: 'Hard -> Easy', offset: -14, line: 'svg-line-accent-bold', interval: 'svg-interval-primary', dot: 'svg-dot-primary', soft: 'svg-dot-accent-soft', labelDx: -10, anchor: 'end' },
    hard: { short: 'Hard -> Hard', offset: 14, line: 'svg-line-danger', interval: 'svg-interval-danger', dot: 'svg-dot-danger', soft: 'svg-dot-danger-soft', labelDx: 10, anchor: 'start' },
} as const;

const reading = (value: number | null, digits?: number) => value === null ? 'n/a' : digits === undefined ? String(value) : value.toFixed(digits);

function sequenceReadout(arm: SpacingArm, sequence: SpacingSequence) {
    const hrv = sequence.hrvMs.map(value => reading(value, 0)).join(' -> ');
    const pulse = sequence.restingBpm.map(value => reading(value)).join(' -> ');
    return `Wake ${sequence.wakeDate} \u00b7 ${ARM_STYLE[arm.second].short} \u00b7 D1 strain ${sequence.strain[0].toFixed(1)}, D2 strain ${sequence.strain[1].toFixed(1)} \u00b7 HRV ${hrv} ms \u00b7 RHR ${pulse} bpm`;
}

function Trajectory({ arms, field, unit, axisLabel, label, onRead }: {
    arms: SpacingArm[]; field: Field; unit: string; axisLabel: string; label: string; onRead: (text: string) => void;
}) {
    const values = arms.flatMap(arm => arm.sequences.flatMap(sequence => sequence[field])).filter((value): value is number => value !== null);
    const scale = axisScale(values);
    const y = (value: number) => BOTTOM - (Math.max(scale.min, Math.min(scale.max, value)) - scale.min) / Math.max(1e-6, scale.max - scale.min) * (BOTTOM - TOP);
    const read = (text: string) => ({ onMouseEnter: () => onRead(text), onClick: () => onRead(text), style: { cursor: 'pointer' } });
    return (
        <svg viewBox="0 0 500 285" className="chart" role="img" aria-label={label}>
            {scale.ticks.map(tick => (
                <g key={tick}>
                    <line x1={LEFT} y1={y(tick)} x2={RIGHT} y2={y(tick)} className="svg-grid" />
                    <text x={LEFT - 8} y={y(tick) + 4} textAnchor="end" className="l">{tick}</text>
                </g>
            ))}
            {STAGE_X.map((x, stage) => (
                <g key={stage}>
                    <line x1={x} y1={TOP} x2={x} y2={BOTTOM} className="svg-grid" strokeOpacity="0.45" />
                    <text x={x} y={BOTTOM + 20} textAnchor="middle" className="l">{STAGES[stage]}</text>
                </g>
            ))}
            <text x="15" y={(TOP + BOTTOM) / 2} textAnchor="middle" className="l" transform={`rotate(-90 15 ${(TOP + BOTTOM) / 2})`}>{axisLabel}</text>
            {arms.map(arm => arm.sequences.map((sequence, index) => sequence[field].map((value, stage) => value !== null && (
                // Dots of one group are spread sideways a little so equal readings stay visible.
                <circle key={`${arm.second}-${index}-${stage}`} cx={STAGE_X[stage]! + ARM_STYLE[arm.second].offset + (index % 5 - 2) * 2.2} cy={y(value)}
                    r="2.8" className={ARM_STYLE[arm.second].soft} {...read(sequenceReadout(arm, sequence))} />
            ))))}
            {arms.map(arm => {
                const look = ARM_STYLE[arm.second];
                const name = `${look.short} (n = ${arm.sequences.length})`;
                return (
                    <g key={arm.second}>
                        <polyline points={arm[field].map((stat, stage) => `${STAGE_X[stage]! + look.offset},${y(stat.mean)}`).join(' ')} className={look.line} />
                        {arm[field].map((stat, stage) => {
                            const x = STAGE_X[stage]! + look.offset, top = y(stat.mean + stat.half), bottom = y(stat.mean - stat.half);
                            return (
                                <g key={stage}>
                                    <line x1={x} y1={top} x2={x} y2={bottom} className={look.interval} />
                                    <line x1={x - 4} y1={top} x2={x + 4} y2={top} className={look.interval} />
                                    <line x1={x - 4} y1={bottom} x2={x + 4} y2={bottom} className={look.interval} />
                                    <circle cx={x} cy={y(stat.mean)} r="5" className={look.dot}
                                        {...read(`${name} \u00b7 ${STAGES[stage]}: unadjusted mean ${stat.mean.toFixed(1)} ${unit} (+/- ${stat.half.toFixed(1)} ${unit}, 95% mean SE interval)`)} />
                                    <text x={x + look.labelDx} y={y(stat.mean) + 4} textAnchor={look.anchor} className="v">{stat.mean.toFixed(1)}</text>
                                </g>
                            );
                        })}
                    </g>
                );
            })}
        </svg>
    );
}

/** Wake HRV and resting heart rate before, between and after two days: hard then easy against hard then hard. */
export function HardDaySpacingChart({ easy, hard }: HardDaySpacing) {
    const [readout, setReadout] = useState(HINT);
    const arms = [easy, hard];
    const counts = `${easy.sequences.length} hard-easy and ${hard.sequences.length} hard-hard sequences`;
    return (
        <figure className="conn-figure">
            <div className="conn-split">
                <div className="conn-panel">
                    <p className="fd-method-label">Pre-specified observational hypothesis test</p>
                    <p className="conn-panel-title"><b>Primary: HRV trajectories (ms)</b> - {easy.sequences.length} hard-easy vs. {hard.sequences.length} hard-hard (unadjusted means)</p>
                    <div className="chart-scroll fd-focus-scroll" tabIndex={0} role="region" aria-label="Primary HRV trajectories chart">
                        <Trajectory arms={arms} field="hrvMs" unit="ms" axisLabel="Wake HRV (ms)" onRead={setReadout}
                            label={`HRV trajectories across pre-event, after day 1 hard, and after day 2 for ${counts}`} />
                    </div>
                </div>
                <div className="conn-panel">
                    <p className="fd-method-label">Descriptive summary</p>
                    <p className="conn-panel-title"><b>Secondary outcome: resting HR (bpm)</b> - descriptive trajectories (HRV p-value does not apply)</p>
                    <div className="chart-scroll fd-focus-scroll" tabIndex={0} role="region" aria-label="Secondary resting heart rate trajectories chart">
                        <Trajectory arms={arms} field="restingBpm" unit="bpm" axisLabel="Wake RHR (bpm)" onRead={setReadout}
                            label={`Resting heart rate trajectories for ${counts} (secondary descriptive readout)`} />
                    </div>
                </div>
            </div>
            <div className="conn-legend">
                <span className="conn-legend-item"><span className="conn-swatch conn-swatch-accent" aria-hidden="true" />Hard -&gt; Easy (n = {easy.sequences.length}, unadjusted mean +/- 1.96 SE)</span>
                <span className="conn-legend-item"><span className="conn-swatch conn-swatch-danger" aria-hidden="true" />Hard -&gt; Hard (n = {hard.sequences.length}, unadjusted mean +/- 1.96 SE)</span>
                <span className="conn-legend-item"><span className="conn-swatch conn-swatch-muted" aria-hidden="true" />Individual nonoverlapping sequences</span>
            </div>
            <p className="vitals-readout" aria-live="polite">{readout}</p>
        </figure>
    );
}
