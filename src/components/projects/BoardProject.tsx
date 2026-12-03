import Link from 'next/link'
import board from '@/data/board.json'
import { otherProjects, selectedProjects, type ProjectMeta, type StorySection } from '@/data/projects'
import { Picture, Repo } from './parts'

const { copy } = board

/** One shelf card. A board project is filed under its stage; an earlier story under its tags. */
function Card({ story, heading: Heading, priority = false }: { story: ProjectMeta; heading: 'h2' | 'h3'; priority?: boolean }) {
  const p = board.projects.find(x => x.slug === story.slug)
  const kicker = p ? copy.stages.filter(s => s.projects.includes(p.id)).map(s => s.label).concat(p.dates) : [story.dates, ...story.tags].filter(Boolean)
  return <article data-board-project={p?.id}>
    <Picture src={story.previewImage} alt={story.previewAlt} size={story.previewSize} artwork={story.artwork} priority={priority} position={story.previewPosition}/><p className="board-kicker">{kicker.join(' · ')}</p>
    <Heading className="title-lg">{story.title}</Heading><p>{story.promise}</p>
    <div className="bp-actions"><Link className="btn-secondary" href={story.caseStudyHref}>{copy.openLabel}</Link><Repo href={story.github} title={story.title} label={copy.githubLabel}/></div>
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

/**
 * The parts under what was built, where there are facts for them. How it works takes the right column.
 * With nothing to put there, the other parts sit side by side. The closing part comes last, below both columns.
 */
function Parts({ story }: { story: ProjectMeta }) {
  if (story.sections.length === 0 && !story.closing) return null
  const part = (s: StorySection) => <section className="bp-part" key={s.heading}><h2 className="board-kicker">{s.heading}</h2>{s.list?<ul>{s.items.map(x=><li key={x}>{x}</li>)}</ul>:<p>{s.items.join(' ')}</p>}</section>
  const how = story.sections.filter(s => s.heading === 'How it works')
  const rest = story.sections.filter(s => s.heading !== 'How it works')
  return <div className="bp-parts">
    {how.length > 0 ? <><div>{rest.map(part)}</div><div>{how.map(part)}</div></> : rest.map(part)}
    {story.closing && part(story.closing)}
  </div>
}

/**
 * One project page. Every project reads the same way: the title, the line under it, the introduction and
 * the picture, then what was built, then the problem, the stack and how it works where there are facts for them,
 * and last the closing part when the story has one.
 */
export function Study({ story }: { story: ProjectMeta }) {
  const [intro, ...built] = story.bullets
  const { link } = story
  return <section className="board-view project-study" aria-label="Project story">
    <nav><Link className="link-quiet mobile-link-target inline-flex items-center text-xs" href="/projects">{copy.backShelf}</Link></nav>
    {story.dates && <p className="board-kicker" data-project-date>{story.dates}</p>}
    <div className="bp-intro"><header><h1 className="display">{story.title}</h1><h2 className="title-lg">{story.headline ?? story.promise}</h2><p className="lede">{intro}</p></header><figure><Picture src={story.previewImage} alt={story.previewAlt} size={story.previewSize} artwork={story.artwork} priority position={story.previewPosition}/>{story.caption&&<figcaption className="caption">{story.caption}</figcaption>}</figure></div>
    <section className="bp-example"><h2 className="board-kicker">{copy.builtLabel}</h2><ul>{built.map(x=><li key={x}>{x}</li>)}</ul></section>
    <Parts story={story}/>
    {(link || story.github) && <p className="bp-actions">
      {link && link.href === story.github
        ? <>{copy.seeLabel}: <Repo href={story.github} title={story.title} label={link.label}/></>
        : <>
          {/* A bare web address is introduced. A link that says what it opens stands alone. */}
          {link && <>{!link.label.includes(' ') && `${copy.seeLabel}: `}<a className="bp-link" href={link.href}>{link.label}</a></>}
          <Repo href={story.github} title={story.title} label={copy.githubLabel}/>
        </>}
    </p>}
    <footer><Link className="bp-link" href="/projects">{copy.another}</Link></footer>
  </section>
}
