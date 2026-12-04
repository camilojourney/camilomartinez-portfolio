import '@/styles/globals.css'
import '@/styles/board.css'
import '@/styles/animations.css'
import type { Metadata } from 'next'
import { Inter, Instrument_Serif } from 'next/font/google'
import { GeistMono } from 'geist/font/mono'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { baseUrl, EMAIL, GITHUB, IDENTITY, LINKEDIN, OPEN_TO, PLACE, ROLE, SITE_NAME, X_PROFILE } from '@/lib/site'
import Footer from '@/components/shared/footer'
import ChatWidget from '@/components/ChatWidget'
import { cn } from '@/lib/utils'

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })
const instrumentSerif = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
})

const SITE_TITLE = `${SITE_NAME} | ${ROLE}`
const SITE_DESCRIPTION = `${IDENTITY} ${OPEN_TO}, ${PLACE}.`

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    'AI evaluation',
    'AI implementation',
    'LLM evaluation',
    'AI agents',
    'human review',
    'New York City',
    'Camilo Martinez',
    'Juan Camilo Martinez',
  ],
  authors: [{ name: 'Camilo Martinez' }],
  creator: 'Camilo Martinez',
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: baseUrl,
    siteName: SITE_NAME,
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: `${baseUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [`${baseUrl}/og-image.png`],
    creator: '@camilojourney',
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: baseUrl,
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
      { url: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  // verification: Google Search Console code should be added here once registered
  category: 'Technology',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const shouldRenderVercelTelemetry = Boolean(process.env.VERCEL || process.env.VERCEL_ENV)

  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${baseUrl}/#person`,
    name: SITE_NAME,
    alternateName: 'Juan Camilo Martinez',
    url: baseUrl,
    jobTitle: ROLE,
    description: IDENTITY,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'New York',
      addressRegion: 'NY',
      addressCountry: 'US',
    },
    sameAs: [GITHUB, LINKEDIN, X_PROFILE],
    knowsAbout: ['LLM evaluation', 'AI agents', 'Prompt engineering', 'Python', 'SQL', 'API integration'],
    image: `${baseUrl}/og-image.png`,
    email: `mailto:${EMAIL}`,
  }

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${baseUrl}/#website`,
    name: SITE_NAME,
    url: baseUrl,
    description: IDENTITY,
    author: { '@id': `${baseUrl}/#person` },
  }

  const schemaData = [personSchema, websiteSchema]

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(inter.variable, instrumentSerif.variable, GeistMono.variable)}
    >
      <head>
        {/* Theme resolves before paint: saved choice, else the OS preference. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var t = localStorage.getItem('theme');
                  if (t !== 'light' && t !== 'dark') {
                    t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                  }
                  document.documentElement.setAttribute('data-theme', t);
                } catch (e) {
                  document.documentElement.setAttribute('data-theme', 'light');
                }
              })();
            `,
          }}
        />
        <meta name="theme-color" content="#f7f6f2" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#131311" media="(prefers-color-scheme: dark)" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" type="image/png" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="msapplication-TileColor" content="#f7f6f2" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
          suppressHydrationWarning
        />
      </head>
      <body suppressHydrationWarning className="min-h-screen bg-page font-sans text-ink antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <div className="flex min-h-screen flex-col">
          <main id="main-content" className="w-full flex-1" tabIndex={-1}>
            {children}
          </main>
          <Footer />
          <ChatWidget />
          {shouldRenderVercelTelemetry && (
            <>
              <Analytics />
              <SpeedInsights />
            </>
          )}
        </div>
      </body>
    </html>
  )
}
