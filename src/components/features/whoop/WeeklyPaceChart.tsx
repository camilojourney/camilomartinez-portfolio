'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ChartYearPicker } from './ChartYearPicker';
import { InfoDot } from './InfoDot';
import { drawWeeklyPace, monoFont, type PaceGeometry } from './weekly-pace-canvas';
import { nextWeekReadout, paceSummary, paceYears, weekReadout, weekYear, wrapReadout, type PaceSummaryCell, type PaceWeek, type ReadoutLine, type WeeklyPace } from './weekly-pace';

type View = 'all' | number;

const KEY_MOVES: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity };
const READOUT_FONT_PX = 12.5;
const VIEW_NAME = (view: View) => view === 'all' ? 'all recorded weeks' : String(view);

/** The weeks a view shows: every recorded week, or those of one year. */
function weeksIn(pace: WeeklyPace, view: View): PaceWeek[] {
    return view === 'all' ? pace.weeks : pace.weeks.filter(week => weekYear(pace.weeks, week) === view);
}

/** What the readout says for the chosen slot: a recorded week, or next week's suggested range after the last one. */
function readoutRows(weeks: PaceWeek[], next: WeeklyPace['next'], selected: number): string[][] {
    const chosen = weeks[selected];
    if (chosen) return weekReadout(chosen);
    return next && selected === weeks.length ? nextWeekReadout(next) : [['Pick a week on the chart']];
}

/** Scrolls a sideways chart so the chosen week stays in view. */
function keepInView(box: HTMLDivElement, at: PaceGeometry, index: number) {
    const center = at.left + (index + 0.5) * at.step;
    if (center < box.scrollLeft + 24) box.scrollLeft = Math.max(0, center - 48);
    else if (center > box.scrollLeft + box.clientWidth - 24) box.scrollLeft = center - box.clientWidth + 48;
}

function PaceControls({ years, view, onView, showReference, onToggleReference }: {
    years: number[]; view: View; onView: (view: View) => void; showReference: boolean; onToggleReference: () => void;
}) {
    return (
        <div className="fd-weekly-controls">
            {years.length > 1 && (
                <ChartYearPicker<View> label="Weekly chart years" selected={view} onSelect={onView}
                    options={[['all', years.length === 2 ? 'Both years' : 'All years'], ...years.map(year => [year, year] as const)]} />
            )}
            <div className="fd-weekly-toggles">
                <button type="button" className="fd-ref-toggle" aria-pressed={showReference} onClick={onToggleReference}>
                    Show 12 personal reference
                </button>
            </div>
        </div>
    );
}

function PaceLegend() {
    return (
        <div className="fd-weekly-legend">
            <div className="flex items-center gap-2"><span className="fd-swatch-neutral" aria-hidden="true" /><span className="text-muted text-sm">Qualifying (5+ days)</span></div>
            <div className="flex items-center gap-2"><span className="fd-swatch-partial" aria-hidden="true" /><span className="text-muted text-sm">Partial (3-4 days)</span></div>
            <div className="flex items-center gap-2">
                <span className="fd-swatch-estimate" aria-hidden="true" /><span className="text-muted text-sm">Gap estimate (0-2 days)</span>
                <InfoDot id="fd-gap-estimate-note" label="How gap estimates are calculated">
                    Weeks with 0-2 recorded days are too thin for a real average. The diamond shows the average of the last three qualifying weeks (5+ days) within the previous six. It is an estimate only: it never sets the band or earns a flag.
                </InfoDot>
            </div>
            <div className="flex items-center gap-2"><span className="fd-swatch-band" aria-hidden="true" /><span className="text-muted text-sm">Recent range and mean</span></div>
            <div className="flex items-center gap-2"><span className="fd-swatch-amber-ring" aria-hidden="true" /><span className="text-muted text-sm">Above recent range</span></div>
        </div>
    );
}

/** The four figures under the chart; the last is next week's suggested range, with its explanation. */
function PaceStats({ cells, hasNext, showReference }: { cells: PaceSummaryCell[]; hasNext: boolean; showReference: boolean }) {
    return (
        <dl className="fd-stats-bar fd-weekly-stats">
            {cells.map((cell, index) => (
                <div key={cell.label} className="fd-weekly-stat">
                    <dt>
                        {cell.label}
                        {index === 3 && (
                            <InfoDot id="fd-next-week-note" label="How next week's suggested range is calculated">
                                Next week&apos;s range is the lowest to highest of your last four full weeks (within the previous six). Staying inside it keeps the week at your recent pace. It is a description of your own pattern, not medical advice.
                                {showReference && ' The dashed line marks 12, your personal reference.'}
                            </InfoDot>
                        )}
                    </dt>
                    <dd data-next={index === 3 ? (hasNext ? 'range' : 'none') : undefined}>{cell.value}</dd>
                    <dd>{cell.note}</dd>
                </div>
            ))}
        </dl>
    );
}

function PaceMethods() {
    return (
        <details className="fd-methods-details fd-weekly-methods">
            <summary>Methods: how weeks are averaged and gaps are handled</summary>
            <div className="fd-methods-details-body">
                <p>Weeks run Monday to Sunday. We average valid strain readings by day first, leaving out zeros and missing days. The band shows the lowest and highest of the last four qualifying weeks within the previous six weeks; the line is their average. We need at least three. Lighter sections carry the reference across short gaps. Three weeks in a row with fewer than five days reset it. Partial and estimated weeks never set the band or earn a flag: guessing can hide a spike.</p>
                <p><strong>Gap estimates.</strong> For weeks with 0-2 days, a diamond averages the last three qualifying weeks in that six-week window. Estimate only.</p>
                <p><strong>Next week&apos;s suggested range.</strong> The same rule one week ahead: the lowest to highest of your last four full weeks within the previous six, with their average in the middle. At least three are needed, and the current week counts once it is complete. It describes your recent pace and is not a health target.</p>
                <p><strong>Curves.</strong> The band and the average are drawn as smooth curves. Hover a week for its exact figures.</p>
            </div>
        </details>
    );
}

/** Weekly Average Strain vs. Recent Pace: every recorded week against the range of the weeks before it. */
export function WeeklyPaceChart({ pace }: { pace: WeeklyPace }) {
    const years = useMemo(() => paceYears(pace.weeks), [pace.weeks]);
    const [view, setView] = useState<View>('all');
    const weeks = useMemo(() => weeksIn(pace, view), [pace, view]);
    const next = weeks[weeks.length - 1] === pace.weeks[pace.weeks.length - 1] ? pace.next : null;
    const slots = weeks.length + (next ? 1 : 0);
    const [selected, setSelected] = useState(weeks.length - 1);
    const [showReference, setShowReference] = useState(false);
    const [readoutWidth, setReadoutWidth] = useState(0);

    const scroller = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const readout = useRef<HTMLParagraphElement>(null);
    const geometry = useRef<PaceGeometry | null>(null);

    const draw = () => {
        const box = scroller.current, target = canvas.current;
        if (!box || !target) return;
        geometry.current = drawWeeklyPace(target, {
            all: pace.weeks, weeks, next, selected, showReference,
            viewport: box.clientWidth, scrollLeft: box.scrollLeft, wide: view === 'all',
        });
    };
    // Observers and listeners are set up once and always call the newest draw.
    const latestDraw = useRef(draw);
    useEffect(() => {
        latestDraw.current = draw;
        draw();
    });

    useEffect(() => {
        const box = scroller.current, text = readout.current;
        if (!box || !text) return;
        const redraw = () => latestDraw.current();
        let frame = 0;
        const onScroll = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(redraw);
        };
        const resize = new ResizeObserver(() => {
            setReadoutWidth(text.clientWidth);
            redraw();
        });
        resize.observe(box);
        // The canvas reads its colors and its font from the page: repaint when either changes.
        const theme = new MutationObserver(redraw);
        theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
        document.fonts?.addEventListener('loadingdone', redraw);
        box.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            resize.disconnect();
            theme.disconnect();
            document.fonts?.removeEventListener('loadingdone', redraw);
            box.removeEventListener('scroll', onScroll);
        };
    }, []);

    // A new view opens on its latest weeks.
    useEffect(() => {
        if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
    }, [view]);

    const choose = (nextView: View) => {
        setView(nextView);
        setSelected(weeksIn(pace, nextView).length - 1);
    };

    const pick = (event: PointerEvent<HTMLCanvasElement>) => {
        const at = geometry.current;
        if (!at) return;
        const index = Math.floor((event.clientX - event.currentTarget.getBoundingClientRect().left - at.left) / at.step);
        setSelected(Math.min(at.slots - 1, Math.max(0, index)));
    };

    const onKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
        const move = KEY_MOVES[event.key];
        if (move === undefined || !weeks.length) return;
        event.preventDefault();
        const index = Math.min(slots - 1, Math.max(0, selected + move));
        setSelected(index);
        if (scroller.current && geometry.current) keepInView(scroller.current, geometry.current, index);
    };

    const lines = readoutLines(readoutRows(weeks, next, selected), readoutWidth);
    const summary = paceSummary(pace, weeks, String(view));

    return (
        <div className="fd-subchart-block" data-fd-weekly>
            <div className="fd-weekly-head-row">
                <div className="fd-card-head">
                    <p className="fd-method-label">Descriptive summary</p>
                    <h3 className="title-sm fd-card-title">Weekly Average Strain vs. Recent Pace</h3>
                    <p className="fd-card-takeaway">
                        Solid dots average weeks with 5+ recorded days. Open circles show 3-4 day partials. Amber means above your recent recorded range, not a fatigue warning.
                    </p>
                </div>
            </div>
            <PaceControls years={years} view={view} onView={choose} showReference={showReference} onToggleReference={() => setShowReference(on => !on)} />
            <div ref={scroller} className="overflow-x-auto pb-2 fd-focus-scroll" role="region" aria-label="Weekly average strain against the recent recorded range">
                <canvas ref={canvas} className="fd-weekly-canvas" tabIndex={0} role="img"
                    aria-label={`Weekly average strain against the recent recorded range, ${VIEW_NAME(view)}. Left and right arrow keys move between weeks; the selected week is described in the readout below the chart.`}
                    onPointerMove={event => { if (event.pointerType === 'mouse') pick(event); }}
                    onPointerDown={pick} onKeyDown={onKeyDown} />
            </div>
            <p ref={readout} className="fd-weekly-readout" aria-live="polite">
                {lines.map((line, index) => <span key={index} data-row={line.row}>{line.text}</span>)}
            </p>
            <p className="fd-weekly-hint">Hover, tap or use the arrow keys on the chart to read any week.</p>
            <div className="mt-4 flex flex-col gap-4">
                <PaceLegend />
                <PaceStats cells={summary} hasNext={Boolean(pace.next)} showReference={showReference} />
                <PaceMethods />
                <p className="fd-weekly-links">
                    For the immediate next-morning response, see <a href="#daily-bands-heading">Daily strain bands</a> and <a href="#hard-day-spacing-heading">Hard-day spacing</a>.
                </p>
            </div>
        </div>
    );
}

let probe: CanvasRenderingContext2D | null | undefined;

/** The readout rows broken into lines that fit the measured width; one line per row until it is measured. */
function readoutLines(rows: string[][], width: number): ReadoutLine[] {
    if (width) probe ??= document.createElement('canvas').getContext('2d');
    const context = probe;
    if (!width || !context) return rows.map((parts, row) => ({ text: parts.join(' \u00b7 '), row }));
    const fonts = [monoFont(READOUT_FONT_PX, 600), monoFont(READOUT_FONT_PX)];
    return wrapReadout(rows, (text, row) => {
        context.font = fonts[Math.min(row, 1)]!;
        return context.measureText(text).width <= width - 8;
    });
}
