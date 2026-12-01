import type { Metadata } from 'next'

// The sign-in is for the owner only: no page links to it and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Sign in',
  robots: { index: false, follow: false },
}

export default function SignInLayout({ children }: { children: React.ReactNode }) {
  return children
}
