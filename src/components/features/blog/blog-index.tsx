import Link from 'next/link'
import { getPostsNewestFirst } from '@/app/(main)/blog/utils'
import PageShell from '@/components/shared/page-shell'
import { countTopics, postsOnTopic, type Topic } from '@/lib/blog-topics'
import { SITE_NAME } from '@/lib/site'
import { BlogPosts } from './posts'

/** What the blog is for. The owner's own phrase, tidied; shown on the page and to search engines. */
export const BLOG_LEDE =
  'AI helps us understand more broadly and explore ideas. A philosophy of how to use it is a fundamental skill.'
export const BLOG_ABOUT =
  'I write here about what I find important: AI, my personal philosophy, or both, and how to think about them.'
export const BLOG_DESCRIPTION = `${SITE_NAME} on AI, personal philosophy, and how to think about both.`

export function blogTopics(): Topic[] {
  return countTopics(getPostsNewestFirst())
}

/** The blog's index: every post, or the posts on one topic when `topic` is that topic's slug. */
export function BlogIndex({ topic }: { topic?: string }) {
  const posts = getPostsNewestFirst()
  const topics = countTopics(posts)
  const active = topics.find((t) => t.slug === topic)
  const shown = active ? postsOnTopic(posts, active.slug) : posts
  const choices = [
    { name: 'All', href: '/blog', count: posts.length, current: !active },
    ...topics.map((t) => ({ name: t.name, href: `/blog/topic/${t.slug}`, count: t.count, current: t === active })),
  ]

  return (
    <PageShell currentPage="blog" maxWidth="default">
      <header className="rise-in border-b border-line pb-10 md:pb-14">
        <h1 className="display">Blog</h1>
        <p className="lede mt-6">{BLOG_LEDE}</p>
        <p className="body-muted mt-4 max-w-2xl">{BLOG_ABOUT}</p>
      </header>
      {topics.length > 0 && (
        <nav
          aria-label="Filter posts by topic"
          className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-line py-2 text-[0.9375rem] md:py-4"
        >
          <span className="text-xs uppercase tracking-wide text-muted">Topics</span>
          {choices.map((choice) => (
            // The list changes in place: the reader stays where they are on the page.
            <Link
              key={choice.href}
              href={choice.href}
              scroll={false}
              aria-current={choice.current ? 'page' : undefined}
              className={`nav-focus-target mobile-link-target inline-flex items-center justify-center gap-1.5 transition-colors ${
                choice.current ? 'text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              <span className={choice.current ? 'underline decoration-accent decoration-2 underline-offset-[0.45em]' : undefined}>
                {choice.name}
              </span>
              <span className="text-xs tabular-nums text-muted">{choice.count}</span>
            </Link>
          ))}
        </nav>
      )}
      <section aria-label={active ? `Posts on ${active.name}` : 'Posts'}>
        <BlogPosts posts={shown} />
      </section>
    </PageShell>
  )
}
