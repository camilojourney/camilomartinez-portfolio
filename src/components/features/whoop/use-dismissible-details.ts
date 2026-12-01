import { useEffect, type RefObject } from 'react';

/** Closes an open <details> on Escape or on a press anywhere outside it. */
export function useDismissibleDetails(details: RefObject<HTMLDetailsElement | null>) {
    useEffect(() => {
        const close = (event: PointerEvent | KeyboardEvent) => {
            const box = details.current;
            if (!box?.open) return;
            const dismissed = event instanceof KeyboardEvent
                ? event.key === 'Escape'
                : !(event.target instanceof Node && box.contains(event.target));
            if (dismissed) box.open = false;
        };
        document.addEventListener('pointerdown', close);
        document.addEventListener('keydown', close);
        return () => {
            document.removeEventListener('pointerdown', close);
            document.removeEventListener('keydown', close);
        };
    }, [details]);
}
