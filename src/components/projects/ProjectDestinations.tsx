import type { ProjectMeta } from '@/data/projects'

/** Only catalogued destinations are public. In particular, a private project need not have a link. */
export default function ProjectDestinations({ project }: { project: ProjectMeta }) {
  const { appHref, appLabel, github } = project
  const links = [
    [appHref, appLabel || 'View live app'],
    [github, 'GitHub repository'],
  ] as const
  return links.map(([href, label]) => href && (
    <a key={href} href={href} className="link mobile-link-target"
      {...(href.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {label}
    </a>
  ))
}
