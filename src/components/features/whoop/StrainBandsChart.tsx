import type { StrainBand, StrainBands } from './strain-outcomes';

// Drawn in a 520 x 280 box: one column per 2-point strain band from 4 to 20, recovery from 30% to 80%.
const LEFT = 44, RIGHT = 508, TOP = 14, BOTTOM = 244, COLUMN = 58;
const y = (percent: number) => BOTTOM - (Math.max(30, Math.min(80, percent)) - 30) / 50 * (BOTTOM - TOP);
/** Bands below this strain sit in the shaded "no measurable cost" zone. */
const ZONE_END = 12;
const columnX = (band: StrainBand) => LEFT + (band.from - 4) / 2 * COLUMN + COLUMN / 2;
const tone = (band: StrainBand) => band.from < ZONE_END ? 'primary' : band.from < 14 ? 'warn' : 'danger';

/** Next-morning recovery by the strain of the day before: the mean of each band with its 95% interval. */
export function StrainBandsChart({ bands, average }: StrainBands) {
    const label = 'Next-morning recovery by the strain of the day before, with 95 percent intervals';
    return (
        <div className="chart-scroll fd-focus-scroll" tabIndex={0} role="region" aria-label={label}>
            <svg viewBox="0 0 520 280" className="chart" role="img" aria-label={label}>
                {[40, 50, 60, 70, 80].map(percent => (
                    <g key={percent}>
                        <line x1={LEFT} x2={RIGHT} y1={y(percent)} y2={y(percent)} className="svg-grid" />
                        <text x={LEFT - 6} y={y(percent) + 4} textAnchor="end" className="l">{percent}%</text>
                    </g>
                ))}
                <rect x={LEFT} y={TOP} width={(ZONE_END - 4) / 2 * COLUMN} height={BOTTOM - TOP} className="svg-zone-live" />
                <text x={LEFT + (ZONE_END - 4) / 4 * COLUMN} y="28" textAnchor="middle" className="svg-zone-label">no measurable cost</text>
                <line x1={LEFT} x2={RIGHT} y1={y(average)} y2={y(average)} className="svg-ref-line" />
                <text x={RIGHT} y={y(average) - 5} textAnchor="end" className="svg-ref-label">your average {average.toFixed(0)}%</text>
                {bands.map(band => {
                    const x = columnX(band), name = `${band.from}-${band.from + 2}`;
                    return (
                        <g key={band.from}>
                            <line x1={x} x2={x} y1={y(band.high)} y2={y(band.low)} className={`svg-interval-${tone(band)}`} />
                            {tone(band) === 'danger' && <circle cx={x} cy={y(band.mean)} r="8" className="svg-ring-danger" aria-hidden="true" />}
                            <circle cx={x} cy={y(band.mean)} r="5" className={`svg-dot-${tone(band)}`}>
                                <title>{`Strain ${name}: ${band.mean.toFixed(1)}% (95% interval ${band.low.toFixed(0)}-${band.high.toFixed(0)}%), ${band.days} days`}</title>
                            </circle>
                            <text x={x} y="260" textAnchor="middle" className="l">{name}</text>
                            {/* The day count sits under the interval, and clear of the average line's label. */}
                            <text x={x} y={Math.max(y(band.low) + 14, y(average) + 14.8)} textAnchor="middle" className="l-sm">{band.days} d</text>
                        </g>
                    );
                })}
                <text x={(LEFT + RIGHT) / 2} y="276" textAnchor="middle" className="l">Strain of the day before</text>
            </svg>
        </div>
    );
}
