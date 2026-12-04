import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const posts = vi.hoisted(() => ({ list: [] as unknown[] }))

vi.mock('@/app/(main)/blog/utils', () => ({
  getPostsNewestFirst: () => posts.list,
  formatDate: (date: string) => date,
}))
vi.mock('@/components/shared/page-shell', () => ({
  default: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}))

import { BlogIndex } from '../blog-index'

const post = (slug: string, topics: string[]) => ({
  slug,
  topics,
  content: '',
  metadata: { title: `Post ${slug}`, publishedAt: '2026-01-01', summary: `About ${slug}` },
})

const filterLinks = (html: string) =>
  [...html.matchAll(/<a[^>]*href="(\/blog[^"]*)"[^>]*>.*?<span[^>]*>([^<]+)<\/span><span[^>]*>(\d+)<\/span><\/a>/g)].map(
    ([, href, name, count]) => ({ href, name, count: Number(count) }),
  )

describe('the blog index', () => {
  beforeEach(() => {
    posts.list = []
  })

  it('says there are no posts yet, points at the work and shows no topic filter', () => {
    const html = renderToStaticMarkup(<BlogIndex />)
    expect(html).toContain('No posts yet')
    expect(html).toContain('The first ones are being written. Until then, my projects show how I think about AI.')
    expect(html).toContain('href="/projects"')
    expect(html).not.toContain('Filter posts by topic')
    expect(html).not.toContain('<article')
  })

  it('brings the topic filter back with the first posts, counting each topic', () => {
    posts.list = [post('a', ['Tools']), post('b', ['Tools', 'Programming'])]
    const html = renderToStaticMarkup(<BlogIndex />)
    expect(html).not.toContain('No posts yet')
    expect(filterLinks(html)).toEqual([
      { href: '/blog', name: 'All', count: 2 },
      { href: '/blog/topic/tools', name: 'Tools', count: 2 },
      { href: '/blog/topic/programming', name: 'Programming', count: 1 },
    ])
    expect(html.match(/<article/g)).toHaveLength(2)
  })

  it('lists only the posts on the chosen topic', () => {
    posts.list = [post('a', ['Tools']), post('b', ['Tools', 'Programming'])]
    const html = renderToStaticMarkup(<BlogIndex topic="programming" />)
    expect(html.match(/<article/g)).toHaveLength(1)
    expect(html).toContain('Post b')
    expect(html).not.toContain('Post a')
  })
})
