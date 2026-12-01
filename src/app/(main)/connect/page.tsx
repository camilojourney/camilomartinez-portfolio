import type { Metadata } from 'next'
import ConnectCard from '@/components/features/connect/ConnectCard'
import LinkedPoints from '@/components/features/connect/LinkedPoints'
import { baseUrl, IDENTITY } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Connect',
  description:
    'Save Camilo Martinez to your contacts, call, email, or connect on LinkedIn and Instagram.',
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
    <div data-connect-page className="connect-stage theme-dark min-h-screen">
      <style>{`
        body:has([data-connect-page]) footer,
        body:has([data-connect-page]) [data-chat-widget] {
          display: none !important;
        }
      `}</style>

      <LinkedPoints />
      <section className="rise-in relative mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10 md:px-6">
        <ConnectCard contactLink />
      </section>
    </div>
  )
}
