'use client'

import Link from 'next/link'
import Image from 'next/image'
import type { ReactNode } from 'react'
import { projects, type ProjectMeta, type ProjectStatus } from '@/data/projects'
import { projectsAt, stagesOf, type StageId } from '@/data/signal-path'
import { StageFilterStatus, useStageFilter } from './stage-filter'

const statusLabel: Record<ProjectStatus, string> = {
  live: 'Live',
  'in-progress': 'In progress',
  prototype: 'Prototype',
  concept: 'Concept',
}

function appLabel(p: ProjectMeta): string {
  return p.appLabel || (p.isExternalApp ? 'Launch live app' : 'View live app')
}

function ProjectLinks({ p, className = '' }: { p: ProjectMeta; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem] font-medium ${className}`}>
      <Link href={p.caseStudyHref} className="link mobile-link-target">
        Case study
      </Link>
      {p.appHref && (
        <a
          href={p.appHref}
          {...(p.isExternalApp ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          className="link mobile-link-target"
        >
          {appLabel(p)}
        </a>
      )}
      {p.apiHref && (
        <a href={p.apiHref} target="_blank" rel="noopener noreferrer" className="link mobile-link-target">
          {p.apiLabel || 'API docs'}
        </a>
      )}
    </div>
  )
}

function Thumb({
  p,
  sizes,
  priority = false,
  className = '',
}: {
  p: ProjectMeta
  sizes: string
  priority?: boolean
  className?: string
}) {
  const contain = p.slug === 'astoria-conquest'
  return (
    <Link
      href={p.caseStudyHref}
      className={`thumb aspect-[16/10] ${contain ? 'thumb-contain' : ''} ${className}`}
      aria-label={`${p.title} case study`}
    >
      {p.previewImage ? (
        <Image src={p.previewImage} alt={`${p.title} preview`} fill sizes={sizes} priority={priority} />
      ) : (
        <span className="flex h-full items-center justify-center text-sm text-muted">Preview coming soon</span>
      )}
    </Link>
  )
}

function ProjectTitle({ p, className }: { p: ProjectMeta; className: string }) {
  return (
    <h3 className={className}>
      <Link href={p.caseStudyHref} className="mobile-link-target hover:text-accent">
        {p.title}
      </Link>
    </h3>
  )
}

function TopicList({
  tags,
  label,
  className,
  status,
}: {
  tags: string[]
  label: string
  className: string
  /** Index rows lead the list with the project status. */
  status?: string
}) {
  return (
    <ul className={`dotted-list caption flex flex-wrap gap-x-2 ${className}`} aria-label={label}>
      {status && <li>{status}</li>}
      {tags.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}

function FeatureRow({ p }: { p: ProjectMeta }) {
  return (
    <article id={`p-${p.slug}`} className="scroll-mt-32 grid gap-8 py-10 first:pt-0 md:grid-cols-2 md:items-center md:gap-16 md:py-14">
      <div>
        <span className={`status ${p.status === 'live' ? 'status-live' : ''}`}>{statusLabel[p.status]}</span>
        <ProjectTitle p={p} className="title-md mt-3" />
        <p className="body-muted mt-3 max-w-[52ch]">{p.description}</p>
        <TopicList tags={p.tags} label="Topics" className="mt-4" />
        <ProjectLinks p={p} className="mt-5" />
      </div>
      <div className="order-first md:order-none">
        <Thumb p={p} sizes="(min-width: 768px) 50vw, 100vw" priority />
      </div>
    </article>
  )
}

function IndexRow({ p }: { p: ProjectMeta }) {
  return (
    <article id={`p-${p.slug}`} className="scroll-mt-32 grid grid-cols-[5rem_minmax(0,1fr)] gap-x-4 gap-y-2 py-5 md:grid-cols-12 md:gap-8 md:py-6">
      <Thumb p={p} sizes="(min-width: 768px) 12vw, 5rem" className="self-start md:col-span-2" />
      <div className="md:col-span-3">
        <ProjectTitle p={p} className="title-sm" />
        <TopicList
          tags={p.tags}
          label="Status and topics"
          status={statusLabel[p.status]}
          className="mt-1 text-[0.8125rem]"
        />
      </div>
      <p className="body-muted col-span-2 text-[0.9375rem] md:col-span-4">{p.description}</p>
      <ProjectLinks p={p} className="col-span-2 text-sm md:col-span-3" />
    </article>
  )
}

/** Which of a section's projects stay under the picked stage. */
function keepStage(items: ProjectMeta[], stage: StageId | null): ProjectMeta[] {
  return stage ? items.filter((p) => stagesOf(p).includes(stage)) : items
}

/** What a section with nothing left says: where the matches went. */
function emptyStageNote(stage: StageId | null): string {
  const elsewhere = stage ? projectsAt(stage, projects).length : 0
  if (elsewhere === 0) return 'Nothing matches this stage yet.'
  return `No selected work at this stage. ${elsewhere} ${elsewhere === 1 ? 'project matches' : 'projects match'} below.`
}

/**
 * One section of the project list. It keeps the projects on the stage picked in the hero, so the
 * list, the count line and the hero control always agree. With no stage picked, or outside a
 * StageFilterProvider, every project shows.
 */
export function ProjectSection({
  items,
  variant,
  headingId,
  className,
  head,
  showStatus,
  hideWhenEmpty,
}: {
  items: ProjectMeta[]
  variant: 'feature' | 'index'
  headingId: string
  className: string
  head: ReactNode
  /** Put the count line above the heading. Only the first section does. */
  showStatus?: boolean
  /** Drop the whole section, heading included, when no project in it matches. */
  hideWhenEmpty?: boolean
}) {
  const { stage } = useStageFilter()
  const visible = keepStage(items, stage)
  if (hideWhenEmpty && visible.length === 0) return null

  const Row = variant === 'feature' ? FeatureRow : IndexRow

  return (
    <section className={className} aria-labelledby={headingId}>
      {showStatus && <StageFilterStatus />}
      {head}
      {visible.length > 0 ? (
        <div className="row-list">
          {visible.map((p) => (
            <Row key={p.slug} p={p} />
          ))}
        </div>
      ) : (
        <p className="body-muted py-5 text-[0.9375rem]">{emptyStageNote(stage)}</p>
      )}
    </section>
  )
}
