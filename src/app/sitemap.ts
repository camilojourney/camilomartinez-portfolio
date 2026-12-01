import { getBlogPosts } from '@/app/(main)/blog/utils'
import { blogTopics } from '@/components/features/blog/blog-index'
import { otherProjects, selectedProjects } from '@/data/projects'
import { baseUrl } from '@/lib/site'

export default async function sitemap() {
  const blogs = getBlogPosts().map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: post.metadata.publishedAt,
  }))

  const today = new Date().toISOString().split('T')[0]

  // The projects the Work page shows. A project page that opens by address only is not listed.
  const projectRoutes = [...selectedProjects, ...otherProjects].map((p) => ({
    url: `${baseUrl}${p.caseStudyHref}`,
    lastModified: today,
  }))

  const staticRoutes = [
    '',
    '/about',
    '/blog',
    '/bookshelf',
    '/connect',
    '/contact',
    '/projects',
    '/privacy-policy',
    '/terms-of-service',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: today,
  }))

  const topicRoutes = blogTopics().map((topic) => ({
    url: `${baseUrl}/blog/topic/${topic.slug}`,
    lastModified: today,
  }))

  return [...staticRoutes, ...projectRoutes, ...blogs, ...topicRoutes]
}
