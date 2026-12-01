import type { Metadata } from 'next'
import ConnectCard from '@/components/features/connect/ConnectCard'
import { baseUrl, IDENTITY } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Connect',
  description:
    'Connect with Camilo Martinez on LinkedIn and Instagram.',
  alternates: {
    canonical: `${baseUrl}/connect`,
  },
  openGraph: {
    title: 'Connect | Camilo Martinez',
    description: IDENTITY,
    url: `${baseUrl}/connect`,
    images: [{ url: `${baseUrl}/og?title=${encodeURIComponent('Connect with Camilo')}` }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Connect | Camilo Martinez',
    description: IDENTITY,
  },
}

/** Quick-connect card used behind a QR code. Standalone: no header, footer or chat. */
export default function ConnectPage() {
  return (
    <div data-connect-page className="relative min-h-screen">
      <style>{`
        body:has([data-connect-page]) footer,
        body:has([data-connect-page]) [data-chat-widget] {
          display: none !important;
        }
      `}</style>

      <section className="rise-in mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-12 md:px-6">
        <ConnectCard />
      </section>
    </div>
  )
}
