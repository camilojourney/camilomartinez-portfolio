'use client';

import { useRef, type ReactNode } from 'react';
import { useDismissibleDetails } from './use-dismissible-details';

interface InfoPopoverProps {
    /** What the toggle says; `iconOnly` shows just the plus and keeps this as its name. */
    label: string;
    iconOnly?: boolean;
    className?: string;
    children: ReactNode;
}

/**
 * A plus that opens more information in a floating box, so nothing below it moves.
 * Escape or a press outside closes it, and opening one closes the other on the page.
 */
export function InfoPopover({ label, iconOnly = false, className = '', children }: InfoPopoverProps) {
    const details = useRef<HTMLDetailsElement>(null);

    useDismissibleDetails(details);

    return (
        <details ref={details} name="habits-info" className={`hb-pop ${className}`}>
            <summary title={iconOnly ? label : undefined}>
                {iconOnly ? <span className="sr-only">{label}</span> : label}
            </summary>
            <div className="hb-pop-body">{children}</div>
        </details>
    );
}
