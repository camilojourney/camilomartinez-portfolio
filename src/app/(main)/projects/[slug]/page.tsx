import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Study } from '@/components/projects/BoardProject'
import PageShell from '@/components/shared/page-shell'
import { projectStories } from '@/data/projects'

type PageProps = { params: Promise<{ slug: string }> }

const storyAt = (slug: string) => projectStories.find(p => p.slug === slug)

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const story = storyAt((await params).slug)
  return story ? { title: story.title, description: story.promise } : {}
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const story = storyAt((await params).slug)
  if (!story) notFound()
  return <PageShell currentPage="projects" maxWidth="full"><Study story={story}/></PageShell>
}

export function generateStaticParams() { return projectStories.map(({slug}) => ({slug})) }
