import { projects, type ProjectMeta } from '@/data/projects'
import { SITE_HOST } from '@/lib/site'

/**
 * The Signal path in the home hero draws the sentence "from research papers to real users" as six
 * stages. Picking a stage keeps the projects that have proof there.
 *
 * THE OWNER EDITS THIS FILE to change which project sits on which stage (PROJECT_STAGES below).
 * Every wording line shown in the hero lives in signal-path-copy.ts and is marked draft there.
 */

export type StageId = 'research' | 'models' | 'pipelines' | 'agents' | 'evaluation' | 'users'

export interface Stage {
  id: StageId
  label: string
}

/** Path order, left to right on desktop and top to bottom on a phone. */
export const STAGES: readonly Stage[] = [
  { id: 'research', label: 'Research' },
  { id: 'models', label: 'Models' },
  { id: 'pipelines', label: 'Pipelines' },
  { id: 'agents', label: 'Agents' },
  { id: 'evaluation', label: 'Evaluation' },
  { id: 'users', label: 'Users' },
]

type EditableStage = Exclude<StageId, 'users'>

/**
 * OWNER TO CHECK: which of the first five stages each project has proof on.
 * This is a reading of each project's description (report section 6, minus "Users"), not a fact
 * stored anywhere else. A project can sit on several stages or on none.
 *
 * "Users" is not listed here: it is decided by isPublicLiveApp below, so it cannot drift from the
 * project's own live link.
 *
 * Focus Time and Astoria Conquest have no stage: their only live link is a page on this site, so
 * they appear only when no stage is picked. Give them a stage here if a reading fits.
 */
export const PROJECT_STAGES: Record<string, readonly EditableStage[]> = {
  'invoz-ai': ['research', 'models', 'pipelines'],
  'holus-observatory': ['agents', 'evaluation'],
  holus: ['pipelines', 'agents'],
  pilaster: ['evaluation'],
  'ai-advisor-board': ['agents'],
  holusight: ['models'],
  'job-tracker': ['pipelines'],
  genpeli: ['models', 'pipelines'],
  'interactive-chatbot': ['evaluation'],
  'fitness-dashboard': ['pipelines'],
  'focus-time': [],
  'astoria-conquest': [],
  'accountability-partner': ['pipelines'],
  'nlp-data-science': ['research'],
  'hrv-research': ['research', 'models'],
  'uber-nyc-dashboard': [],
}

/**
 * THE USERS RULE. A project is on "Users" when it is live and its app link is an absolute web link
 * to a host other than camilomartinez.co and www.camilomartinez.co. Links to pages on this site
 * (relative paths) and projects with no app link do not count. A subdomain such as
 * uber.camilomartinez.co counts: it is its own deployment, outside this site's code.
 */
export function isPublicLiveApp(p: ProjectMeta): boolean {
  if (p.status !== 'live' || !p.appHref) return false
  let url: URL
  try {
    url = new URL(p.appHref)
  } catch {
    // Relative paths and unreadable links are not public links outside this site.
    return false
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
  return url.hostname !== SITE_HOST && url.hostname !== `www.${SITE_HOST}`
}

/** The stages a project has proof on, in path order. */
export function stagesOf(p: ProjectMeta): StageId[] {
  const listed = PROJECT_STAGES[p.slug] ?? []
  return STAGES.map((s) => s.id).filter((id) => (id === 'users' ? isPublicLiveApp(p) : listed.includes(id)))
}

export function projectsAt(stage: StageId, list: readonly ProjectMeta[] = projects): ProjectMeta[] {
  return list.filter((p) => stagesOf(p).includes(stage))
}
