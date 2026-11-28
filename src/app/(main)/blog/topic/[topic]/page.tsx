import type { Metadata } from 'next'
import { BlogIndex, blogTopics } from '@/components/features/blog/blog-index'
import { baseUrl } from '@/lib/site'

interface PageProps {
  params: Promise<{ topic: string }>
}

// One page per topic that has a post. Any other address under /blog/topic is not found.
export const dynamicParams = false

export function generateStaticParams() {
  return blogTopics().map((topic) => ({ topic: topic.slug }))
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
  return <BlogIndex topic={slug} />
}
