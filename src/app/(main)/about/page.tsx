import Link from 'next/link'
import PageShell from '@/components/shared/page-shell'
import ScrollReveal from '@/components/shared/scroll-reveal'
import { SKILLS } from '@/data/profile'
import { LINKEDIN, MAILTO, OPEN_TO, PLACE } from '@/lib/site'
import Chat from './chat'

/**
 * Every fact on this page comes from the owner's public profile (identity, summary, experience,
 * projects, education, skills). Add nothing here that the profile does not say.
 */
const timeline = [
    {
        year: '2014 - 2021',
        title: 'BS Petroleum Engineering',
        description: 'Universidad Industrial de Santander, Colombia.',
    },
    {
        year: '2020 - 2021',
        title: 'Data Research Analyst, Torre.ai',
        description: 'Cleaned and validated professional-profile data for a recruiting marketplace and analyzed how users behaved on it.',
    },
    {
        year: '2021 - 2023',
        title: 'Co-Founder, CPS Technology',
        description: 'Ran the store and ads for a Mercado Libre computer-accessories business that reached about US$4K in monthly sales.',
    },
    {
        year: '2023 - 2026',
        title: 'MS Business Analytics, Baruch College',
        description: 'Zicklin School of Business, New York. CUNY Startups Accelerator, Spring 2024.',
    },
    {
        year: '2025 - 2026',
        title: 'Invoz',
        description: 'A dictation app and speaking coach for people who want to be understood at work.',
    },
    {
        year: '2025 - 2026',
        title: 'Syncloom',
        description: 'Turn an idea into a draft, keep its edit history and approve the exact version before it can post.',
    },
    {
        year: 'Now',
        title: OPEN_TO,
        description: `${PLACE}.`,
    },
]

const values = [
    { title: 'The pass rule comes first', desc: 'I set the pass rule before the results come in, and I say so when a product does not pass.' },
    { title: 'Autonomous when it is safe', desc: 'I let a workflow run on its own once it passes its tests, and keep a person\'s approval on the steps where a mistake would matter.' },
    { title: 'Documentation before code', desc: 'I write each project\'s vision and specs, direct AI coding agents to build it, and test the result.' },
    { title: 'Honest about gaps', desc: 'I do not perform expertise I do not have. If I do not know something, I say so, then I go learn it.' },
]

/** A ruled section of the page: its heading, then whatever it holds. */
/** A titled section. The last one on the page has no space under it: the page shell sets the space above the footer. */
function Band({ id, title, last = false, children }: { id: string; title: string; last?: boolean; children: React.ReactNode }) {
    return (
        <ScrollReveal>
            <section className={`border-t border-line ${last ? 'pt-12 md:pt-16' : 'py-12 md:py-16'}`} aria-labelledby={`${id}-heading`}>
                <h2 id={`${id}-heading`} className="title-lg">{title}</h2>
                {children}
            </section>
        </ScrollReveal>
    )
}

export default function AboutPage() {
    return (
        <PageShell currentPage="about" maxWidth="wide">
            {/* Hero */}
            {/* The title needs five of the twelve columns. The facts take the other seven, so they sit
                beside it and each degree fits on one line. */}
            <header className="rise-in grid gap-8 border-b border-line pb-12 md:grid-cols-12 md:gap-16 md:pb-16">
                <div className="md:col-span-5">
                    <h1 className="display">About Camilo</h1>
                </div>
                <dl className="facts self-end md:col-span-7">
                    <dt>Based in</dt>
                    <dd>New York, NY</dd>
                    <dt>Education</dt>
                    <dd>
                        {/* Indented 14px, so the degrees start under the first letter of the Status line below. */}
                        <ul className="list-disc space-y-1 pl-3.5 marker:text-muted">
                            <li>MS Business Analytics, Baruch College</li>
                            <li>BS Petroleum Engineering, Universidad Industrial de Santander</li>
                        </ul>
                    </dd>
                    <dt>Status</dt>
                    <dd>
                        {/* The line wraps here, so the dot sits on its first line instead of the middle of the block. */}
                        <span className="status status-live items-start text-ink before:mt-[0.4rem] before:shrink-0">{OPEN_TO}</span>
                    </dd>
                </dl>
            </header>

            <div className="grid gap-12 py-12 md:grid-cols-12 md:gap-16 md:py-16">
                {/* Story */}
                <ScrollReveal className="md:col-span-7">
                    <section aria-labelledby="story-heading">
                        <h2 id="story-heading" className="title-lg">How did I get here?</h2>
                        <div className="prose mt-6">
                            <p>
                                I studied petroleum engineering in Colombia. My first data job was at Torre.ai, a recruiting marketplace, where I cleaned and validated professional-profile data and analyzed how users behaved on it.
                            </p>
                            <p>
                                Then I co-founded CPS Technology, a computer-accessories store on Mercado Libre that reached about US$4K in monthly sales. I ran the store and the ads, tested products with small ad budgets before buying stock, and reported sales, margin and ad spend to my co-founder, who planned inventory and logistics from it.
                            </p>
                            <p>
                                In 2023 I started an MS in Business Analytics at Baruch College in New York and began building my own AI projects. <strong>I design AI products and test whether they work, with the pass rule set before the results come in, and I say so when they do not.</strong>
                            </p>
                            <p>
                                With <strong>Invoz</strong>, I worked on speech recognition from the speaker&apos;s point of view: can I dictate into the app I already use, and which sounds make me harder to understand? My goal was a world where language is no longer a barrier.
                            </p>
                            <p>
                                <strong>Syncloom</strong> turns one written idea into posts in English or Spanish. Nothing is published until I approve the exact version, so a draft I edit needs my approval again. Its first version also scored every post with LLM judges and rubrics before it reached me.
                            </p>
                            <p>
                                I build these with AI coding agents. I write the vision and the specs, review what the agents produce and add human review before anything goes out.
                            </p>
                            <p>
                                Outside of work, I play sports: mainly running, boxing and lifting. I read a lot. I consider myself ambitious, willing to take risks and learn, and I am always trying to get better.
                            </p>
                        </div>
                    </section>
                </ScrollReveal>

                {/* Timeline */}
                <ScrollReveal className="md:col-span-5">
                    <section aria-labelledby="timeline-heading">
                        <h2 id="timeline-heading" className="title-lg">Timeline</h2>
                        <ol className="row-list mt-6">
                            {timeline.map((item) => (
                                <li key={item.title} className="grid grid-cols-[4rem_minmax(0,1fr)] gap-4 py-4">
                                    <span className="pt-0.5 text-sm font-medium tabular-nums text-muted">{item.year}</span>
                                    <div>
                                        <h3 className="title-sm">{item.title}</h3>
                                        <p className="body-muted mt-1">{item.description}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>
                </ScrollReveal>
            </div>

            {/* Skills */}
            <Band id="skills" title="What I build with">
                <dl className="row-list mt-6">
                    {SKILLS.map((skill) => (
                        <div key={skill.title} className="grid gap-2 py-5 md:grid-cols-12 md:gap-8">
                            <dt className="title-sm md:col-span-4">{skill.title}</dt>
                            <dd className="body-muted md:col-span-8">{skill.description}</dd>
                        </div>
                    ))}
                </dl>
            </Band>

            {/* Values */}
            <Band id="values" title="How I work">
                <div className="mt-6 grid gap-x-12 gap-y-8 sm:grid-cols-2">
                    {values.map((v) => (
                        <div key={v.title}>
                            <h3 className="title-sm">{v.title}</h3>
                            <p className="body-muted mt-2">{v.desc}</p>
                        </div>
                    ))}
                </div>
            </Band>

            {/* Bookshelf */}
            <Band id="bookshelf" title="Bookshelf">
                {/* The button sits to the right of the sentence, and under it when they do not fit on one line. */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
                    <p className="body-muted max-w-xl">Books that shaped my thinking on AI, data science, systems thinking, and personal growth.</p>
                    <Link href="/bookshelf" className="btn-secondary">
                        Open my bookshelf
                    </Link>
                </div>
            </Band>

            {/* Chat */}
            <ScrollReveal>
                <section className="border-t border-line py-12 md:py-16" aria-labelledby="chat-heading">
                    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                        <h2 id="chat-heading" className="title-lg">Ask me anything</h2>
                        <p className="caption">An assistant that knows my background. Try it.</p>
                    </div>
                    <div className="panel overflow-hidden">
                        <Chat />
                    </div>
                </section>
            </ScrollReveal>

            {/* CTA */}
            <Band id="cta" title={OPEN_TO} last>
                <p className="body-muted mt-3 max-w-xl">Available now. {PLACE}.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                    <a href={MAILTO} className="btn-primary">
                        Send email
                    </a>
                    <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                        Connect on LinkedIn
                    </a>
                </div>
            </Band>
        </PageShell>
    )
}
