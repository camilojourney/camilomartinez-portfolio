import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Apps',
  description: 'Live applications built by Camilo Martinez: the fitness dashboard, the habits board, the Astoria street map and Focus Time.',
}

export default function AppsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
