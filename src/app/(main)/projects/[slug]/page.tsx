import { notFound } from 'next/navigation'
import { Study } from '@/components/projects/BoardProject'
import CurrentProjectStudy from '@/components/projects/CurrentProjectStudy'
import PageShell from '@/components/shared/page-shell'
import board from '@/data/board.json'
import { projectStories } from '@/data/projects'

type PageProps = { params: Promise<{ slug: string }> }
export default async function ProjectDetailPage({ params }: PageProps) {
  const { slug } = await params
  const selected = board.projects.find(p => p.slug === slug)
  if (selected) return <PageShell currentPage="projects" maxWidth="full"><Study project={selected}/></PageShell>
  const archived = projectStories.find(p => p.slug === slug)
  if (!archived) notFound()
  return <CurrentProjectStudy project={archived}/>
}

export function generateStaticParams() { return projectStories.map(({slug}) => ({slug})) }
