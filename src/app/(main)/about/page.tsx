import PageShell from '@/components/shared/page-shell'
import ScrollReveal from '@/components/shared/scroll-reveal'
import { LINKEDIN, MAILTO } from '@/lib/site'
import Chat from './chat'

const timeline = [
    {
        year: '2018',
        title: 'Petroleum Engineering, Colombia',
        description: 'Graduated. Learned to think in systems, constraints, and optimization under pressure.',
    },
    {
        year: '2022',
        title: 'NYC, MS Business Analytics, Baruch',
        description: 'Moved to New York with no safety net. Bartended four nights a week. Built ML projects every other waking hour.',
    },
    {
        year: '2025 - 2026',
        title: 'Invoz',
        description: 'A Mac dictation app and speaking coach for people who want to be understood at work.',
    },
    {
        year: '2025 - 2026',
        title: 'Syncloom',
        description: 'Turn an idea into a draft, keep its edit history and approve the exact version before it can post.',
    },
    {
        year: 'Now',
        title: 'Production AI systems, still hungry',
        description: 'Shipping audio ML, agent infrastructure, and full-stack applications from Queens. Looking for a team that builds things that matter.',
    },
]

const skills = [
    {
        title: 'Audio/Speech ML',
        description: 'Whisper, wav2vec2, Parselmouth, Silero VAD. I built a production pronunciation scoring system, not a wrapper around an API.',
    },
    {
        title: 'Multi-Agent Systems',
        description: 'LangGraph orchestration, Redis event bus, health preflight, observability, silo isolation. I think about agent reliability the way SREs think about uptime.',
    },
    {
        title: 'Full-Stack & Data',
        description: 'TypeScript, Next.js, FastAPI, PostgreSQL, Redis. I build the entire stack because waiting for someone else to unblock you is a luxury early-stage does not have.',
    },
    {
        title: 'Business-Aware Engineering',
        description: 'MS in Business Analytics means I think about cost-per-inference and unit economics at the architecture stage. Not after launch.',
    },
]

const values = [
    { title: 'Systems over motivation', desc: 'I do not rely on feeling motivated. I build structures that produce output regardless: automated pipelines, daily commits, public accountability.' },
    { title: 'Depth over breadth', desc: '46 papers for one feature. Agent orchestration for one system. I would rather master one hard problem than skim ten easy ones.' },
    { title: 'Ship then measure', desc: 'Working software is the only credible argument. I ship first, measure impact, then iterate based on what actually happened, not what I imagined would happen.' },
    { title: 'Honest about gaps', desc: 'I do not perform expertise I do not have. If I do not know something, I say so, then I go learn it. That is faster than pretending.' },
]

export default function AboutPage() {
    return (
        <PageShell currentPage="about" maxWidth="wide">
            {/* Hero */}
            <header className="rise-in grid gap-8 border-b border-line pb-12 md:grid-cols-12 md:gap-12 md:pb-16">
                <div className="md:col-span-8">
                    <h1 className="display">About Camilo</h1>
                    <p className="lede mt-6">
                        Applied AI engineer. Immigrant. Runner. I build things that work and I do not stop until they ship.
                    </p>
                </div>
                <dl className="facts self-end md:col-span-4">
                    <dt>Based in</dt>
                    <dd>Astoria, Queens, New York</dd>
                    <dt>Education</dt>
                    <dd>MS Business Analytics, Baruch College; BS Petroleum Engineering</dd>
                    <dt>Status</dt>
                    <dd>
                        <span className="status status-live text-ink">Open to Applied AI Engineer roles</span>
                    </dd>
                </dl>
            </header>

            <div className="grid gap-12 py-12 md:grid-cols-12 md:gap-16 md:py-16">
                {/* Story */}
                <ScrollReveal className="md:col-span-7">
                    <section aria-labelledby="story-heading">
                        <h2 id="story-heading" className="title-lg">The real version</h2>
                        <div className="prose mt-6">
                            <p>
                                I studied petroleum engineering in Colombia. Good at it, but knew I wanted something different. Moved to New York with a plan: get a master&apos;s degree, learn to build software, figure out the rest later.
                            </p>
                            <p>
                                &ldquo;Figure out the rest later&rdquo; turned out to mean bartending four nights a week at a cocktail bar in Manhattan while taking a full course load at Baruch. The other hours went to building things. Not tutorials. Not demos. <strong>Actual applications that real people use.</strong>
                            </p>
                            <p>
                                With <strong>Invoz</strong>, I worked on speech recognition from the speaker&apos;s point of view: can I dictate into the app I already use, and which sounds make me harder to understand?
                            </p>
                            <p>
                                In the first version of <strong>Syncloom</strong>, I used judges and rubrics to score posts before review. In the Rust version, approval belongs to the exact draft. An edit is not permission to publish.
                            </p>
                            <p>
                                I ship production systems and keep improving them. I run regularly, I am trying to hit every street in Astoria, and I am looking for a team where the bar is high and the problems are real.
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
                                <li key={item.year} className="grid grid-cols-[4rem_minmax(0,1fr)] gap-4 py-4">
                                    <span className="pt-0.5 text-sm font-medium tabular-nums text-muted">{item.year}</span>
                                    <div>
                                        <h3 className="title-sm text-base">{item.title}</h3>
                                        <p className="body-muted mt-1 text-sm">{item.description}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>
                </ScrollReveal>
            </div>

            {/* Skills */}
            <ScrollReveal>
                <section className="border-t border-line py-12 md:py-16" aria-labelledby="skills-heading">
                    <h2 id="skills-heading" className="title-lg">What I build with</h2>
                    <dl className="row-list mt-6">
                        {skills.map((skill) => (
                            <div key={skill.title} className="grid gap-2 py-5 md:grid-cols-12 md:gap-8">
                                <dt className="title-sm md:col-span-4">{skill.title}</dt>
                                <dd className="body-muted md:col-span-8">{skill.description}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            </ScrollReveal>

            {/* Values */}
            <ScrollReveal>
                <section className="border-t border-line py-12 md:py-16" aria-labelledby="values-heading">
                    <h2 id="values-heading" className="title-lg">How I work</h2>
                    <div className="mt-6 grid gap-x-12 gap-y-8 sm:grid-cols-2">
                        {values.map((v) => (
                            <div key={v.title}>
                                <h3 className="title-sm">{v.title}</h3>
                                <p className="body-muted mt-2 text-[0.9375rem]">{v.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>
            </ScrollReveal>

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
            <ScrollReveal>
                <section className="border-t border-line py-12 md:py-16" aria-labelledby="cta-heading">
                    <h2 id="cta-heading" className="title-lg">Looking for Applied AI Engineer roles</h2>
                    <p className="body-muted mt-3 max-w-xl">Available now. Based in New York City, open to US remote.</p>
                    <div className="mt-6 flex flex-wrap gap-3">
                        <a href={MAILTO} className="btn-primary">
                            Send email
                        </a>
                        <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                            Connect on LinkedIn
                        </a>
                    </div>
                </section>
            </ScrollReveal>
        </PageShell>
    )
}
