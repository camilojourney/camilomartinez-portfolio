'use client';

import { useEffect, useRef } from 'react';
import { useDismissibleDetails } from './use-dismissible-details';

const EDGE = 16;

/** "About chart labels": what the label above each chart title means. It floats, so nothing below it moves. */
export function ChartLabelsGuide() {
    const details = useRef<HTMLDetailsElement>(null);
    const body = useRef<HTMLDivElement>(null);
    const summary = useRef<HTMLElement>(null);
    useDismissibleDetails(details);

    // Keeps the open box inside the viewport on a narrow screen.
    const clamp = () => {
        const box = body.current;
        if (!box || !details.current?.open) return;
        box.style.transform = '';
        const { left, right } = box.getBoundingClientRect();
        const shift = left < EDGE ? EDGE - left : Math.min(0, window.innerWidth - EDGE - right);
        if (shift) box.style.transform = `translateX(${Math.round(shift)}px)`;
    };

    useEffect(() => {
        window.addEventListener('resize', clamp);
        return () => window.removeEventListener('resize', clamp);
    }, []);

    const onToggle = () => {
        const box = details.current;
        if (!box) return;
        if (box.open) requestAnimationFrame(clamp);
        // Closing with the keyboard must not strand focus inside the hidden box.
        else if (body.current?.contains(document.activeElement)) summary.current?.focus();
    };

    return (
        <div className="fd-method-guide-row">
            <details ref={details} className="fd-method-guide" onToggle={onToggle}>
                <summary ref={summary}>About chart labels</summary>
                <div ref={body} className="fd-method-guide-body" role="dialog" aria-label="About chart labels">
                    <div className="fd-method-guide-pophead">
                        <span className="fd-method-guide-poptitle">About chart labels</span>
                        <button type="button" className="fd-method-guide-close" aria-label="Close chart labels guide"
                            onClick={() => { if (details.current) details.current.open = false; summary.current?.focus(); }}>
                            &times;
                        </button>
                    </div>
                    <dl>
                        <div>
                            <dt>Descriptive summary</dt>
                            <dd>Summarizing what was recorded.</dd>
                        </div>
                        <div>
                            <dt>Exploratory analysis</dt>
                            <dd>Looking for patterns in the data.</dd>
                        </div>
                        <div>
                            <dt>Pre-specified observational hypothesis test</dt>
                            <dd>Comparing specified groups under a plan written before that analysis.</dd>
                        </div>
                    </dl>
                    <p>These data are observational and personal. No figure is labeled causal, confirmatory, independently validated, or clinically optimal.</p>
                </div>
            </details>
        </div>
    );
}
