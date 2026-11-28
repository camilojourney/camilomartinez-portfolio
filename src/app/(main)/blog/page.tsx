import { Metadata } from 'next'
import { BLOG_DESCRIPTION, BlogIndex } from '@/components/features/blog/blog-index'
import { SITE_NAME, baseUrl } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Blog',
  description: BLOG_DESCRIPTION,
  openGraph: {
    title: `Blog | ${SITE_NAME}`,
    description: BLOG_DESCRIPTION,
    url: `${baseUrl}/blog`,
    type: 'website',
    images: [{ url: `${baseUrl}/og?title=${encodeURIComponent('Blog')}` }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Blog | ${SITE_NAME}`,
    description: BLOG_DESCRIPTION,
  },
  alternates: {
    types: {
      'application/rss+xml': `${baseUrl}/rss`,
    },
  },
}

export default function Page() {
  return <BlogIndex />
}
