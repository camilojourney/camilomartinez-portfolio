import type { ReactNode } from 'react';

/** One titled region of the dashboard: the question it answers, its heading, an introduction, then the charts. */
export function Section({ id, question, title, titleClass = '', intro, children }: {
    id: string;
    question: string;
    title: string;
    titleClass?: string;
    intro: ReactNode;
    children: ReactNode;
}) {
    return (
        <section aria-labelledby={id}>
            <div className="fd-section-head">
                <div>
                    <p className="caption">{question}</p>
                    <h2 id={id} className={`title-lg mt-2 ${titleClass}`}>{title}</h2>
                </div>
                <div className="body-muted space-y-3 [&_strong]:font-semibold [&_strong]:text-ink">{intro}</div>
            </div>
            {children}
        </section>
    );
}
