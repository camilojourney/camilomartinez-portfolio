import PageShell from '@/components/shared/page-shell'
import DraftTag from '@/components/projects/DraftTag'
import HeroIntro from '@/components/projects/HeroIntro'
import EntangledBlochSpheres from '@/components/projects/EntangledBlochSpheres'
import { ProjectSection } from '@/components/projects/ProjectRows'
import { HERO_PROBLEM_LINE } from '@/data/hero-copy'
import { projects } from '@/data/projects'
import { EMAIL, GITHUB, LINKEDIN, MAILTO } from '@/lib/site'

type NavKey = 'projects' | 'about' | 'blog' | 'contact'

const featured = projects.filter((p) => p.tier === 1)
const supporting = projects.filter((p) => p.tier === 2)
const personal = projects.filter((p) => p.tier === 3)

/** The call to action both heroes share: one main button, then the two profiles. */
function HeroActions() {
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <a href={MAILTO} className="btn-primary">
        Email me
      </a>
      <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className="btn-secondary">
        LinkedIn
      </a>
      <a href={GITHUB} target="_blank" rel="noopener noreferrer" className="btn-secondary">
        GitHub
      </a>
    </div>
  )
}

/** The hero the Work page has always had: claim, three buttons, and an at-a-glance list. */
function ClassicHero() {
  return (
    <section className="grid gap-12 border-b border-line py-12 md:grid-cols-12 md:gap-16 md:py-20" aria-labelledby="hero-heading">
      <div className="rise-in md:col-span-7">
        <HeroIntro />
        <HeroActions />
      </div>
      <aside className="rise-in rise-in-2 self-end md:col-span-5" aria-label="At a glance">
        <dl className="facts">
          <dt>Looking for</dt>
          <dd>Open to roles</dd>
          <dt>Location</dt>
          <dd>New York City or US remote</dd>
          <dt>Selected work</dt>
          <dd>{featured.map(project => project.title).join(', ')}</dd>
          <dt>Email</dt>
          <dd>
            <a href={MAILTO} className="link mobile-link-target">
              {EMAIL}
            </a>
          </dd>
        </dl>
      </aside>
    </section>
  )
}

/** The home hero: the claim beside one line on what teams struggle with, the entangled pair, then the call to action. */
function EntangledHero() {
  return (
    <section className="border-b border-line py-12 md:py-20" aria-labelledby="hero-heading">
      <div className="hero-top">
        <div className="rise-in">
          <HeroIntro />
        </div>
        <p className="hero-problem rise-in rise-in-2">
          {HERO_PROBLEM_LINE.text}
          <DraftTag line={HERO_PROBLEM_LINE} />
        </p>
      </div>
      <div className="hero-spheres">
        <EntangledBlochSpheres />
      </div>
      <HeroActions />
      <p className="caption mt-4">Open to roles · New York City or US remote</p>
    </section>
  )
}

export default function ProjectsShowcase({
  currentPage = 'projects',
  showEntangledSpheres = false,
}: {
  currentPage?: NavKey
  /** Home page only: the hero carries the entangled spheres. The page shows them once, so Selected work has none. */
  showEntangledSpheres?: boolean
}) {
  return (
    <PageShell currentPage={currentPage} maxWidth="full" className="pt-0 md:pt-0">
      {showEntangledSpheres ? <EntangledHero /> : <ClassicHero />}

      <div role="region" aria-label="Project catalogue">
      {/* Featured */}
      <ProjectSection
        items={featured}
        variant="feature"
        headingId="featured-heading"
        className="border-b border-line py-12 md:py-20"
        head={
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 md:mb-12">
            <h2 id="featured-heading" className="title-lg">
              Selected work
            </h2>
            <p className="caption">Applications and research</p>
          </div>
        }
      />

      {/* Supporting */}
      <ProjectSection
        items={supporting}
        variant="index"
        headingId="more-heading"
        className="border-b border-line py-12 md:py-20"
        head={
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 md:mb-8">
            <h2 id="more-heading" className="title-lg">
              More projects
            </h2>
            <p className="caption">Full-stack, AI tooling, and data systems</p>
          </div>
        }
      />

      {/* Personal */}
      <ProjectSection
        items={personal}
        variant="index"
        headingId="personal-heading"
        className="py-12 md:py-20"
        head={
          <div className="mb-6 md:mb-8">
            <h2 id="personal-heading" className="title-lg">
              Personal and research
            </h2>
          </div>
        }
      />
      </div>
    </PageShell>
  )
}
