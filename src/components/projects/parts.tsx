import Image from 'next/image'

/** A project's picture, given its real size in pixels. Drawn artwork fills its frame; a screenshot is shown whole. */
export function Picture({ src, alt, size = [1500, 844], artwork = true, priority = false, position }: { src: string; alt: string; size?: [number, number]; artwork?: boolean; priority?: boolean; position?: 'top' }) {
  return <Image src={src} width={size[0]} height={size[1]} unoptimized priority={priority} alt={alt} className={artwork ? 'board-picture' : 'board-picture whole'} style={position ? { objectPosition: position } : undefined} />
}

/** The link to a project's code, when it is public. */
export function Repo({ href, title, label = '' }: { href?: string | null; title: string; label?: string }) {
  if (!href) return null
  return <a href={href} className="bp-link repo" aria-label={title + ' code on GitHub'} target="_blank" rel="noopener noreferrer">
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.5-1.3-1.25-1.64-1.25-1.64-1.02-.7.08-.68.08-.68 1.13.08 1.72 1.15 1.72 1.15 1 1.7 2.62 1.22 3.26.93.1-.73.39-1.22.71-1.5-2.48-.28-5.1-1.24-5.1-5.53 0-1.22.44-2.22 1.15-3-.11-.29-.49-1.43.11-2.98 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.15-1.45 3.09-1.15 3.09-1.15.6 1.55.22 2.69.1 2.98.72.78 1.15 1.78 1.15 3 0 4.3-2.62 5.24-5.12 5.52.4.35.76 1.03.76 2.08v3.09c0 .3.2.64.77.53A11.2 11.2 0 0 0 12 .8Z"/></svg>{label}</a>
}
