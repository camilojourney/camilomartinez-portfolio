import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import PageShell from '@/components/shared/page-shell'
import CurrentProjectStudy from '@/components/projects/CurrentProjectStudy'
import { projectStories as catalog } from '@/data/projects'

// Project data structure
interface ProjectData {
    slug: string
    title: string
    summary: string
    fullDescription: string
    problem: string
    solution: string
    outcome: string
    techStack: string[]
    features: string[]
    status: 'live' | 'in-progress' | 'concept'
    demoUrl?: string
    githubUrl?: string
    imageUrl: string
    galleryImages?: string[]
    appLink?: string
}

// Mock project data - in a real app, this would come from a CMS or database
const projects: ProjectData[] = [
    {
        slug: 'ai-coaching-app',
        title: 'AI Coaching App',
        summary: 'A conceptual personalized coaching application that uses AI to provide tailored guidance for professional development.',
        fullDescription: 'This concept explores how AI can be used to provide personalized professional coaching at scale, combining machine learning with human expertise to create meaningful development experiences.',
        problem: 'Professional coaching is expensive and not accessible to everyone. Many professionals struggle with goal setting, skill development, and career progression without personalized guidance and accountability.',
        solution: 'An AI-powered coaching application that provides personalized guidance based on individual goals, current skills, and career aspirations. The system would use machine learning to track progress and adapt recommendations over time.',
        outcome: 'A scalable coaching solution that makes professional development accessible to a broader audience while providing measurable outcomes and progress tracking.',
        techStack: ['Next.js', 'Python', 'Machine Learning', 'PostgreSQL', 'Analytics APIs'],
        features: [
            'Personalized goal setting and tracking',
            'AI-powered progress analysis',
            'Skill gap identification',
            'Custom learning path recommendations',
            'Progress visualization and reporting',
            'Integration with professional platforms'
        ],
        status: 'concept',
        imageUrl: '/images/previews_main/agents_board.png'
    },
    {
        slug: 'holusight',
        title: 'Holusight - Hybrid Document Search',
        summary: 'Hybrid document retrieval system combining BM25, vector search, and reciprocal rank fusion reranking with answer synthesis.',
        fullDescription: 'Holusight is a local-first document intelligence engine. Point it at a folder of documents and it builds a hybrid search index - combining BM25 keyword search (SQLite FTS5) with vector embeddings (LanceDB) merged via Reciprocal Rank Fusion. Ask a question in natural language, get a synthesized answer with source citations.',
        problem: 'Critical knowledge is locked in PDFs, Word files, and wikis. Standard search returns results - not answers. LLMs hallucinate without grounding. Existing RAG tools require cloud upload and expensive SaaS contracts.',
        solution: 'A local Python library + web UI that runs entirely on your machine. Index any folder in seconds, search with hybrid BM25 + vector retrieval, and get LLM-synthesized answers grounded in your actual documents. Pluggable LLM backends: Claude, OpenAI, Azure, or Ollama for fully offline use.',
        outcome: 'Document search goes from keyword guessing to natural language Q&A. Runs locally - no data leaves the machine. Pluggable into any stack via Python API, CLI, or Streamlit chat UI.',
        techStack: ['Python', 'LanceDB', 'SQLite FTS5', 'Claude API', 'Streamlit', 'BM25 + RRF'],
        features: [
            'Hybrid BM25 + vector search merged with Reciprocal Rank Fusion',
            'LLM answer synthesis grounded in document chunks (no hallucination)',
            'Pluggable LLM backends - Claude, OpenAI, Azure OpenAI, Ollama (offline)',
            'Local-first - all data stays on your machine',
            'Python API + CLI + Streamlit web chat UI',
            'Supports PDF, Word, Markdown, plain text',
        ],
        status: 'in-progress',
        imageUrl: '/images/previews_main/holusight.png',
    },
]

interface PageProps {
    params: Promise<{ slug: string }>
}

export default async function ProjectDetailPage({ params }: PageProps) {
    const { slug } = await params
    const current = catalog.find(p => p.slug === slug && p.bullets)
    if (current) return <CurrentProjectStudy project={current} />
    const project = projects.find(p => p.slug === slug)

    if (!project) {
        notFound()
    }

    const statusMeta = {
        live: { label: 'Live', className: 'status-live' },
        'in-progress': { label: 'In progress', className: 'status-warn' },
        concept: { label: 'Concept', className: '' },
    } as const

    const appHref = project.appLink ?? project.demoUrl
    const isExternalAppLink = appHref?.startsWith('http')
    return (
        <PageShell currentPage="projects" maxWidth="wide">
            <Link href="/projects" className="link-quiet mobile-link-target inline-flex items-center gap-2 text-sm">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
                </svg>
                All projects
            </Link>

            <div role="region" aria-label="Project story">
            {/* Header */}
            <header className="rise-in mt-6 grid gap-8 border-b border-line pb-10 md:grid-cols-12 md:gap-12 md:pb-14">
                <div className="md:col-span-8">
                    <span className={`status ${statusMeta[project.status].className}`}>{statusMeta[project.status].label}</span>
                    <h1 className="display mt-3 text-[clamp(2.25rem,5vw,3.75rem)]">{project.title}</h1>
                    <p className="lede mt-6">{project.summary}</p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        {appHref && (
                            <Link
                                href={appHref}
                                {...(isExternalAppLink ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                className="btn-primary"
                            >
                                View live app
                            </Link>
                        )}
                        {project.githubUrl && (
                            <Link href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                                View code
                            </Link>
                        )}
                    </div>
                </div>
                <dl className="facts self-end md:col-span-4">
                    <dt>Status</dt>
                    <dd>{statusMeta[project.status].label}</dd>
                    <dt>Stack</dt>
                    <dd>{project.techStack.join(', ')}</dd>
                    {appHref && (
                        <>
                            <dt>Link</dt>
                            <dd>
                                <Link
                                    href={appHref}
                                    {...(isExternalAppLink ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                    className="link mobile-link-target"
                                >
                                    {isExternalAppLink ? appHref.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : appHref}
                                </Link>
                            </dd>
                        </>
                    )}
                </dl>
            </header>

            {/* Hero image */}
            <figure className="thumb thumb-contain mt-10 aspect-[2/1] md:mt-14">
                {project.imageUrl ? (
                    <Image
                        src={project.imageUrl}
                        alt={`${project.title} hero visual`}
                        fill
                        sizes="(min-width: 1280px) 72rem, 100vw"
                        className="object-contain"
                        priority
                    />
                ) : (
                    <span className="flex h-full items-center justify-center text-sm text-muted">Preview coming soon</span>
                )}
            </figure>

            {/* Overview */}
            <section className="grid gap-6 py-12 md:grid-cols-12 md:gap-12 md:py-16" aria-labelledby="overview-heading">
                <h2 id="overview-heading" className="title-lg md:col-span-4">Overview</h2>
                <p className="body-muted text-[1.0625rem] md:col-span-8">{project.fullDescription}</p>
            </section>

            {/* Problem / Solution / Outcome */}
            <dl className="row-list border-t border-line">
                {[
                    ['The problem', project.problem],
                    ['The solution', project.solution],
                    ['The outcome', project.outcome],
                ].map(([label, text]) => (
                    <div key={label} className="grid gap-3 py-8 md:grid-cols-12 md:gap-12 md:py-10">
                        <dt className="title-md md:col-span-4">{label}</dt>
                        <dd className="body-muted text-[1.0625rem] md:col-span-8">{text}</dd>
                    </div>
                ))}
            </dl>

            {/* Features & stack */}
            <section className="grid gap-10 border-t border-line py-12 md:grid-cols-12 md:gap-12 md:py-16">
                <div className="md:col-span-7">
                    <h2 className="title-md">Key features</h2>
                    <ul className="row-list mt-4">
                        {project.features.map((feature) => (
                            <li key={feature} className="py-3 text-[0.9375rem] text-ink">
                                {feature}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="md:col-span-5">
                    <h2 className="title-md">Technology</h2>
                    <ul className="mt-4 flex flex-wrap gap-2">
                        {project.techStack.map((tech) => (
                            <li key={tech} className="tag">
                                {tech}
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* CTA */}
            <section className="border-t border-line py-12 md:py-16" aria-labelledby="cta-heading">
                <h2 id="cta-heading" className="title-lg">Interested in this project?</h2>
                <p className="body-muted mt-3 max-w-xl">
                    I&apos;d love to discuss the technical details, challenges overcome, or similar projects I could build for you.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                    <Link href="/contact" className="btn-primary">
                        Let&apos;s discuss this project
                    </Link>
                    {appHref && (
                        <Link
                            href={appHref}
                            {...(isExternalAppLink ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            className="btn-secondary"
                        >
                            View live app
                        </Link>
                    )}
                </div>
            </section>
            </div>
        </PageShell>
    )
}

// Generate static params for all projects
export async function generateStaticParams() {
    return [...projects, ...catalog.filter(p => p.bullets)].map(({ slug }) => ({ slug }))
}
