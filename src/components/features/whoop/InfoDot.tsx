'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const EDGE = 8;

/**
 * A small "i" that opens a short explanation above it. It opens on hover or focus, stays open after
 * a click or tap, and closes on leave, Escape, or a press anywhere else. It floats inside the nearest
 * positioned ancestor, so nothing moves. `id` names the explanation and must be unique on the page.
 */
export function InfoDot({ id, label, children }: { id: string; label: string; children: ReactNode }) {
    const dot = useRef<HTMLButtonElement>(null);
    const tip = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const pinned = useRef(false);

    const show = (next: boolean) => {
        if (!next) pinned.current = false;
        setOpen(next);
    };

    useLayoutEffect(() => {
        if (!open) return;
        const place = () => {
            // The button is a full touch target; the note sits over the small mark inside it.
            const box = tip.current, mark = dot.current?.firstElementChild;
            const host = box?.offsetParent;
            if (!box || !mark || !host) return;
            const h = host.getBoundingClientRect(), d = mark.getBoundingClientRect();
            const centered = d.left - h.left + d.width / 2 - box.offsetWidth / 2;
            const furthest = Math.max(EDGE, host.clientWidth - box.offsetWidth - EDGE);
            box.style.left = `${Math.round(Math.min(furthest, Math.max(EDGE, centered)))}px`;
            box.style.bottom = `${Math.round(h.bottom - d.top + EDGE)}px`;
        };
        const dismiss = (event: PointerEvent | KeyboardEvent) => {
            const outside = event instanceof KeyboardEvent
                ? event.key === 'Escape'
                : event.target !== dot.current && !(event.target instanceof Node && tip.current?.contains(event.target));
            if (outside) show(false);
        };
        place();
        window.addEventListener('resize', place);
        document.addEventListener('keydown', dismiss);
        document.addEventListener('pointerdown', dismiss);
        return () => {
            window.removeEventListener('resize', place);
            document.removeEventListener('keydown', dismiss);
            document.removeEventListener('pointerdown', dismiss);
        };
    }, [open]);

    return (
        <>
            <button ref={dot} type="button" className="fd-info-dot" aria-label={label} aria-expanded={open} aria-describedby={id}
                onMouseEnter={() => show(true)} onMouseLeave={() => { if (!pinned.current) show(false); }}
                onFocus={() => show(true)} onBlur={() => { if (!pinned.current) show(false); }}
                onClick={() => { const next = !pinned.current; show(next); pinned.current = next; }}>
                <span aria-hidden="true">i</span>
            </button>
            <div ref={tip} id={id} className="fd-info-tip" role="tooltip" hidden={!open}>{children}</div>
        </>
    );
}
