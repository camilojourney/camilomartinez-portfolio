import type { ReactNode } from 'react'
import SiteHeader, { type NavPage } from './site-header'

interface PageShellProps {
  children: ReactNode
  currentPage?: NavPage
  /** Content measure. `narrow` is a reading column, `full` spans the shell. */
  maxWidth?: 'narrow' | 'default' | 'wide' | 'full'
  className?: string
  /** Space before the footer. `tight` is the data-dashboard rhythm: 32px on a phone, 40px from a tablet up. */
  endSpace?: 'default' | 'tight'
}

const endSpaces = {
  default: 'pb-20 md:pb-28',
  tight: 'pb-8 md:pb-10',
}

const widths = {
  narrow: 'max-w-3xl',
  default: 'max-w-4xl',
  wide: 'max-w-6xl',
  full: 'max-w-none',
}

export default function PageShell({ children, currentPage = 'home', maxWidth = 'default', className = '', endSpace = 'default' }: PageShellProps) {
  return (
    <>
      <SiteHeader currentPage={currentPage} />
      {/* Every page starts this far under the header: 24px on a phone, 32px from a tablet up. */}
      <div className={`shell ${endSpaces[endSpace]} pt-6 md:pt-8 ${className}`}>
        <div className={`${widths[maxWidth]} w-full`}>{children}</div>
      </div>
    </>
  )
}
