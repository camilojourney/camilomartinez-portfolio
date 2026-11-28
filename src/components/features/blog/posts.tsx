import Link from 'next/link'
import { formatDate, type BlogPost } from '@/app/(main)/blog/utils'

/** The given posts as index rows, in the order given. */
export function BlogPosts({ posts }: { posts: readonly BlogPost[] }) {
  return (
    <div className="row-list">
      {posts.map((post) => (
        <article key={post.slug} className="grid gap-1 py-6 md:grid-cols-12 md:gap-8">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 md:col-span-3 md:block md:pt-1">
            <time dateTime={post.metadata.publishedAt} className="text-sm tabular-nums text-muted">
              {formatDate(post.metadata.publishedAt, false)}
            </time>
            {post.topics.length > 0 && (
              <p className="post-topics text-xs uppercase tracking-wide text-muted md:mt-1.5">{post.topics.join(' · ')}</p>
            )}
          </div>
          <div className="md:col-span-9">
            <h2 className="title-md">
              <Link href={`/blog/${post.slug}`} className="mobile-link-target hover:text-accent">
                {post.metadata.title}
              </Link>
            </h2>
            {post.metadata.summary && (
              <p className="body-muted mt-2 line-clamp-2 text-[0.9375rem]">{post.metadata.summary}</p>
            )}
          </div>
        </article>
      ))}
    </div>
  )
}
