import { describe, expect, it } from 'vitest'
import { projects, type ProjectMeta } from '@/data/projects'
import {
  PROJECT_STAGES,
  STAGES,
  isPublicLiveApp,
  projectsAt,
  stagesOf,
  type StageId,
} from '@/data/signal-path'

const project = (over: Partial<ProjectMeta>): ProjectMeta => ({
  slug: 'x',
  title: 'X',
  description: '',
  tags: [],
  status: 'live',
  category: 'Live App',
  tier: 3,
  caseStudyHref: '/projects/x',
  ...over,
})

describe('the Users stage rule: a live app with a public link outside this site', () => {
  it('counts an app on a host that is not camilomartinez.co', () => {
    expect(isPublicLiveApp(project({ appHref: 'https://invoz.io' }))).toBe(true)
    expect(isPublicLiveApp(project({ appHref: 'https://public-phi-rouge-11.vercel.app' }))).toBe(true)
  })

  it('counts a subdomain of this site, which is its own deployment', () => {
    expect(isPublicLiveApp(project({ appHref: 'https://uber.camilomartinez.co' }))).toBe(true)
  })

  it('does not count a link to a page on this site', () => {
    expect(isPublicLiveApp(project({ appHref: '/apps/focus-time' }))).toBe(false)
    expect(isPublicLiveApp(project({ appHref: 'https://camilomartinez.co/apps/focus-time' }))).toBe(false)
    expect(isPublicLiveApp(project({ appHref: 'https://www.camilomartinez.co/about' }))).toBe(false)
  })

  it('does not mistake a look-alike host for this site', () => {
    expect(isPublicLiveApp(project({ appHref: 'https://camilomartinez.co.example.com' }))).toBe(true)
    expect(isPublicLiveApp(project({ appHref: 'https://notcamilomartinez.co' }))).toBe(true)
  })

  it('does not count a project with no link, an unreadable link, a non-web link or a status other than live', () => {
    expect(isPublicLiveApp(project({ appHref: undefined }))).toBe(false)
    expect(isPublicLiveApp(project({ appHref: 'not a url' }))).toBe(false)
    expect(isPublicLiveApp(project({ appHref: 'mailto:someone@example.com' }))).toBe(false)
    expect(isPublicLiveApp(project({ appHref: 'https://invoz.io', status: 'prototype' }))).toBe(false)
  })

  it('selects exactly the seven projects whose own link leaves the site', () => {
    const users = projectsAt('users', projects).map((p) => p.slug)
    expect(users).toEqual([
      'invoz-ai',
      'holus',
      'pilaster',
      'ai-advisor-board',
      'job-tracker',
      'genpeli',
      'uber-nyc-dashboard',
    ])
  })
})

describe('stage assignment per project (the owner edits PROJECT_STAGES)', () => {
  it('has one entry for every project and none for a project that does not exist', () => {
    expect(Object.keys(PROJECT_STAGES).sort()).toEqual(projects.map((p) => p.slug).sort())
  })

  it('never lists Users by hand, because that stage is decided by the rule', () => {
    for (const [slug, ids] of Object.entries(PROJECT_STAGES)) {
      expect(ids as readonly string[], slug).not.toContain('users')
      for (const id of ids) expect(STAGES.map((s) => s.id), slug).toContain(id)
    }
  })

  it('gives each stage the number of projects the report section 6 reading implies', () => {
    const counts = Object.fromEntries(STAGES.map((s) => [s.id, projectsAt(s.id, projects).length]))
    expect(counts).toEqual({ research: 3, models: 4, pipelines: 6, agents: 3, evaluation: 3, users: 7 })
  })

  it('leaves Focus Time and Astoria Conquest on no stage, which shows only with no filter', () => {
    const none = projects.filter((p) => stagesOf(p).length === 0).map((p) => p.slug)
    expect(none).toEqual(['focus-time', 'astoria-conquest'])
  })

  it('returns a project stages in path order, Users last', () => {
    const invoz = projects.find((p) => p.slug === 'invoz-ai')!
    const order: StageId[] = ['research', 'models', 'pipelines', 'users']
    expect(stagesOf(invoz)).toEqual(order)
  })

  it('keeps the six stages in the order of the hero sentence, research to users', () => {
    expect(STAGES.map((s) => s.label)).toEqual(['Research', 'Models', 'Pipelines', 'Agents', 'Evaluation', 'Users'])
  })
})
