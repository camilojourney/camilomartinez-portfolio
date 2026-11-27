import Image from 'next/image'
import { CaseStudy } from './case-study'
import ProjectDestinations from './ProjectDestinations'
import type { ProjectMeta } from '@/data/projects'

export default function CurrentProjectStudy({ project }: { project: ProjectMeta }) {
  const [lead, ...details] = project.bullets ?? [project.description]
  return (
    <CaseStudy>
      <article aria-label={`${project.title} case study`} className="project-study">
        <header className="border-b border-line pb-8 pt-6 md:py-12">
          <h1 className="display text-balance">{project.title}</h1>
          <p className="caption mt-4">{[project.dates, ...project.tags].filter(Boolean).join(' · ')}</p>
        </header>
        <div className="grid items-start gap-8 py-8 md:grid-cols-2 md:gap-12 md:py-14">
          <div className="min-w-0">
            <p className="lede">{lead}</p>
            {details.length > 0 && <ul className="row-list mt-6 border-y border-line">
              {details.map(bullet => <li key={bullet} className="body-muted py-4">{bullet}</li>)}
            </ul>}
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1"><ProjectDestinations project={project} /></div>
          </div>
          {project.previewImage && <figure className="min-w-0">
            <div className="thumb thumb-contain aspect-[3/2]">
              <Image src={project.previewImage} alt={project.caption || `${project.title} preview`} fill priority sizes="(min-width: 768px) 50vw, 100vw" />
            </div>
            {project.caption && <figcaption className="caption mt-3">{project.caption}</figcaption>}
          </figure>}
        </div>
      </article>
    </CaseStudy>
  )
}
