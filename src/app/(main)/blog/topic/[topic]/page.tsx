import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { BlogIndex, blogTopics } from '@/components/features/blog/blog-index'
import { baseUrl } from '@/lib/site'

interface PageProps {
  params: Promise<{ topic: string }>
}

// Topics that had a page while the sample posts existed. Until a post is filed under one
// again, its old address opens the blog, so links to it still land somewhere.
const FORMER_TOPICS = ['tools', 'programming']

// One page per topic that has a post. Any other address under /blog/topic is not found.
export function generateStaticParams() {
  return [...blogTopics().map((topic) => topic.slug), ...FORMER_TOPICS].map((topic) => ({ topic }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { topic: slug } = await params
  const topic = blogTopics().find((t) => t.slug === slug)
  if (!topic) return {}
  return {
    title: `Blog: ${topic.name}`,
    description: `Posts on ${topic.name}.`,
    alternates: { canonical: `${baseUrl}/blog/topic/${topic.slug}` },
  }
}

export default async function Page({ params }: PageProps) {
  const { topic: slug } = await params
  if (!blogTopics().some((topic) => topic.slug === slug)) {
    if (FORMER_TOPICS.includes(slug)) redirect('/blog')
    notFound()
  }
  return <BlogIndex topic={slug} />
}
