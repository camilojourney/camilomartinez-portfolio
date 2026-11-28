import type { ReactNode } from 'react'
import SiteHeader, { type NavPage } from './site-header'

interface PageShellProps {
  children: ReactNode
  currentPage?: NavPage
  /** Content measure. `narrow` is a reading column, `full` spans the shell. */
  maxWidth?: 'narrow' | 'default' | 'wide' | 'full'
  className?: string
}

const widths = {
  narrow: 'max-w-3xl',
  default: 'max-w-4xl',
  wide: 'max-w-6xl',
  full: 'max-w-none',
}

export default function PageShell({ children, currentPage = 'home', maxWidth = 'default', className = '' }: PageShellProps) {
  return (
    <>
      <SiteHeader currentPage={currentPage} />
      {/* Every page starts this far under the header: 24px on a phone, 32px from a tablet up. */}
      <div className={`shell pb-20 pt-6 md:pb-28 md:pt-8 ${className}`}>
        <div className={`${widths[maxWidth]} w-full`}>{children}</div>
      </div>
    </>
  )
}
