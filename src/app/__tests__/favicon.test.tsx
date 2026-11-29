import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/font/google', () => ({
  Inter: () => ({ variable: '--font-sans' }),
  Instrument_Serif: () => ({ variable: '--font-serif' }),
}))

vi.mock('geist/font/mono', () => ({
  GeistMono: { variable: '--font-geist-mono' },
}))

vi.mock('@vercel/analytics/react', () => ({
  Analytics: () => null,
}))

vi.mock('@vercel/speed-insights/next', () => ({
  SpeedInsights: () => null,
}))

vi.mock('@/components/shared/footer', () => ({
  default: () => null,
}))

vi.mock('@/components/ChatWidget', () => ({
  default: () => null,
}))

import RootLayout, { metadata } from '../layout'

describe('portfolio favicon and app icon assets', () => {
  it('ships a hand-authored SVG favicon optimized for 16px and 32px browser tabs in light and dark themes', () => {
    const faviconPath = join(process.cwd(), 'public', 'favicon.svg')
    expect(existsSync(faviconPath)).toBe(true)

    const svg = readFileSync(faviconPath, 'utf8')
    expect(svg).toContain('<svg')
    expect(svg).toContain('viewBox="0 0 64 64"')
    expect(svg).toContain('prefers-color-scheme: dark')
    expect(svg).toContain('#141414')
    expect(svg).toContain('#eeece6')
  })

  it('registers /favicon.svg as the primary SVG icon in RootLayout head, metadata, and manifest.json', () => {
    const icons = metadata.icons as { icon?: Array<{ url: string; type?: string }> } | undefined
    expect(icons?.icon).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: '/favicon.svg', type: 'image/svg+xml' }),
      ]),
    )

    const html = renderToStaticMarkup(<RootLayout>content</RootLayout>)
    expect(html).toContain('rel="icon" type="image/svg+xml" href="/favicon.svg"')

    const manifestPath = join(process.cwd(), 'public', 'manifest.json')
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      icons?: Array<{ src: string; type?: string }>
    }
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: '/favicon.svg', type: 'image/svg+xml' }),
      ]),
    )
  })
})
