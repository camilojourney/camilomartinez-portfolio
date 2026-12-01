import Image from 'next/image'
import Link from 'next/link'
import board from '@/data/board.json'
import { otherProjects, selectedProjects, type ProjectMeta } from '@/data/projects'

export type BoardStudy = typeof board.projects[number]
const { copy } = board

/** `whole` shows a screenshot uncropped; board artwork fills its frame. */
export function Picture({ project, priority = false, whole = false }: { project: Pick<BoardStudy, 'image' | 'alt'>; priority?: boolean; whole?: boolean }) {
  return <Image src={project.image} width={1500} height={844} unoptimized priority={priority} alt={project.alt} className={whole ? 'board-picture whole' : 'board-picture'} />
}

export function Repo({ project, label = '' }: { project: Pick<BoardStudy, 'repo' | 'title'>; label?: string }) {
  if (!project.repo) return null
  return <a href={project.repo} className="bp-link repo" aria-label={project.title + ' code on GitHub'} target="_blank" rel="noopener noreferrer">
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.5-1.3-1.25-1.64-1.25-1.64-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.15 1.72 1.15 1 1.7 2.62 1.22 3.26.93.1-.73.39-1.22.71-1.5-2.48-.28-5.1-1.24-5.1-5.53 0-1.22.44-2.22 1.15-3-.11-.29-.49-1.43.11-2.98 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.15-1.45 3.09-1.15 3.09-1.15.6 1.55.22 2.69.1 2.98.72.78 1.15 1.78 1.15 3 0 4.3-2.62 5.24-5.12 5.52.4.35.76 1.03.76 2.08v3.09c0 .3.2.64.77.53A11.2 11.2 0 0 0 12 .8Z"/></svg>{label}</a>
}

/** One shelf card. A board project shows its artwork, stage and promise; an earlier story shows its own screenshot, tags and summary. */
function Card({ story, heading: Heading, priority = false }: { story: ProjectMeta; heading: 'h2' | 'h3'; priority?: boolean }) {
  const p = board.projects.find(x => x.slug === story.slug)
  const kicker = p ? copy.stages.filter(s => s.projects.includes(p.id)).map(s => s.label).concat(p.dates) : [story.dates, ...story.tags].filter(Boolean)
  return <article data-board-project={p?.id}>
    <Picture project={p ?? { image: story.previewImage, alt: story.previewAlt }} priority={priority} whole={!p}/><p className="board-kicker">{kicker.join(' · ')}</p>
    <Heading className="title-lg">{story.title}</Heading><p>{p ? p.promise : story.description}</p>
    <div className="bp-actions"><Link className="btn-secondary" href={story.caseStudyHref}>{copy.openLabel}</Link><Repo project={{ repo: story.github ?? null, title: story.title }} label={copy.githubLabel}/></div>
  </article>
}

export function Shelf() {
  return <section className="board-view" aria-label="Project catalogue">
    <p className="board-kicker">{copy.shelfKicker}</p><h1 className="display">{copy.shelfTitle}</h1><p className="lede">{copy.shelfLede}</p>
    <div className="board-shelf">{selectedProjects.map((story,i)=><Card key={story.slug} story={story} heading="h2" priority={i===0}/>)}</div>
    <section className="board-more" aria-labelledby="other-projects">
      <h2 id="other-projects" className="board-kicker">{copy.otherShelfTitle}</h2>
      <div className="board-shelf">{otherProjects.map(story=><Card key={story.slug} story={story} heading="h3"/>)}</div>
    </section>
  </section>
}

export function Study({project:p}:{project:BoardStudy}) {
  const section=(s:BoardStudy['sections'][number])=><section className="bp-part" key={s.heading}><h2 className="board-kicker">{s.heading}</h2>{s.list?<ul>{s.items.map(x=><li key={x}>{x}</li>)}</ul>:<p>{s.items.join(' ')}</p>}</section>
  return <section className="board-view project-study" aria-label="Project story">
    <nav><Link className="link-quiet mobile-link-target inline-flex items-center text-sm" href="/projects">{copy.backShelf}</Link></nav>
    <p className="board-kicker" data-project-date>{p.dates}</p>
    <div className="bp-intro"><header><h1 className="display">{p.title}</h1><h2 className="title-lg">{p.promise}</h2><p className="lede">{p.bullets[0]}</p></header><figure><Picture project={p} priority/>{p.caption&&<figcaption className="caption">{p.caption}</figcaption>}</figure></div>
    <section className="bp-example"><h2 className="board-kicker">{copy.builtLabel}</h2><ul>{p.bullets.slice(1).map(x=><li key={x}>{x}</li>)}</ul></section>
    <div className="bp-parts"><div>{p.sections.filter(s=>s.heading!=='How it works').map(section)}</div><div>{p.sections.filter(s=>s.heading==='How it works').map(section)}</div></div>
    {p.link&&<p className="bp-actions">{copy.seeLabel}: {p.repo ? <Repo project={p} label={p.link}/> : <a className="bp-link" href={p.link.startsWith('camilomartinez.co/')?'/'+p.link.split('/').slice(1).join('/'):'https://'+p.link}>{p.link}</a>}</p>}
    <footer><Link className="bp-link" href="/projects">{copy.another}</Link></footer>
  </section>
}
