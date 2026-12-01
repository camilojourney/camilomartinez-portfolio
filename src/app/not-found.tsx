import { Metadata } from 'next'
import Link from 'next/link'
import EvaluationReport from '@/components/features/not-found/EvaluationReport'
import PageShell from '@/components/shared/page-shell'

export const metadata: Metadata = {
  title: '404 - Page Not Found',
  description: 'The page you are looking for does not exist or has been moved.',
  openGraph: {
    title: '404 - Page Not Found | Camilo Martinez',
    description: 'The page you are looking for does not exist or has been moved.',
  },
}

export default function NotFound() {
  return (
    <PageShell maxWidth="full">
      <div className="rise-in py-10 text-center md:py-16">
        <p className="font-serif text-[clamp(5rem,16vw,10rem)] leading-none text-line" aria-hidden>
          404
        </p>
        <h1 className="title-lg mx-auto mt-4 w-fit max-w-full">This page failed its evaluation</h1>
        <p className="body-muted mx-auto mt-4 max-w-md">
          I test AI systems for a living, so I ran the check on this address too.
        </p>
        <EvaluationReport>
          <Link href="/" className="btn-primary">
            Back to home
          </Link>
          <Link href="/projects" className="btn-secondary">
            See my work
          </Link>
        </EvaluationReport>
        <nav className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm" aria-label="Quick links">
          <Link href="/blog" className="link-quiet mobile-link-target">Blog</Link>
          <Link href="/about" className="link-quiet mobile-link-target">About</Link>
          <Link href="/contact" className="link-quiet mobile-link-target">Contact</Link>
        </nav>
      </div>
    </PageShell>
  )
}
