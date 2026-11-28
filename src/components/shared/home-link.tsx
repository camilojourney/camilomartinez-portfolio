'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

/**
 * The owner's name in the site header. It always leads home. Away from home an arrow in front of
 * it says so, the way a back button appears once a reader has gone a level in.
 */
export default function HomeLink({ name }: { name: string }) {
  const atHome = usePathname() === '/'
  return (
    <Link
      href="/"
      aria-label={`${name}, home`}
      className="nav-focus-target group inline-flex items-baseline gap-2 font-serif text-[1.375rem] leading-none text-ink"
    >
      {!atHome && (
        <span
          aria-hidden="true"
          className="font-sans text-base text-muted transition group-hover:-translate-x-0.5 group-hover:text-ink motion-reduce:transform-none"
        >
          ←
        </span>
      )}
      <span className={atHome ? undefined : 'decoration-1 underline-offset-[0.3em] group-hover:underline'}>{name}</span>
    </Link>
  )
}
