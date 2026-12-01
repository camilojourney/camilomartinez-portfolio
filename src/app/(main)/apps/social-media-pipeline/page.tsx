import Link from 'next/link'
import PageShell from '@/components/shared/page-shell'

export default function SocialMediaPipelinePage() {
  return (
    <PageShell currentPage="apps" maxWidth="wide">
      <Link href="/apps" className="link-quiet mobile-link-target inline-flex items-center gap-2 text-sm">All apps</Link>
      <header className="rise-in mt-6 border-b border-line pb-10 md:pb-14">
        <h1 className="display mt-3">Social Media Pipeline</h1>
        <p className="lede mt-6">Public content generation is currently unavailable.</p>
        <Link href="/projects/social-media-pipeline" className="link mt-5 inline-block text-sm">Read the case study</Link>
      </header>
    </PageShell>
  )
}
