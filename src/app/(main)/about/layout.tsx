import type { Metadata } from 'next'
import { IDENTITY, SITE_NAME } from '@/lib/site'

export const metadata: Metadata = {
  title: 'About',
  description: `About ${SITE_NAME}. ${IDENTITY}`,
}

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
