import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { otherProjects, projectStories, selectedProjects } from '@/data/projects'

const slugs = (stories: { slug: string }[]) => stories.map((story) => story.slug)

describe('the Work page shelves', () => {
  it('opens with the six board projects, then the analytics portfolio as proof of visualizations', () => {
    expect(slugs(selectedProjects)).toEqual([
      'invoz-ai',
      'syncloom',
      'pilaster',
      'fitness-dashboard',
      'job-tracker',
      'elucy',
      'data-analytics-portfolio',
    ])
  })

  it('lists the other kept projects on a second shelf', () => {
    expect(slugs(otherProjects)).toEqual([
      'uber-nyc-dashboard',
      'nlp-data-science',
      'interactive-chatbot',
      'genpeli',
      'ai-advisor-board',
      'focus-time',
      'astoria-conquest',
      'hrv-research',
      'accountability-partner',
    ])
  })

  it('shows no project on both shelves', () => {
    const shown = slugs([...selectedProjects, ...otherProjects])
    expect(new Set(shown).size).toBe(shown.length)
  })

  it('gives every shelf project a picture that exists and a page to open', () => {
    for (const story of [...selectedProjects, ...otherProjects]) {
      expect(existsSync(join(process.cwd(), 'public', story.previewImage)), story.previewImage).toBe(true)
      if (story.slug === 'accountability-partner') continue
      expect(story.caseStudyHref).toBe(`/projects/${story.slug}`)
      expect(slugs(projectStories), story.slug).toContain(story.slug)
    }
  })

  it('opens Accountability Partner on the habits board itself, with no write-up of its own', () => {
    const entry = otherProjects.find((story) => story.slug === 'accountability-partner')
    expect(entry?.caseStudyHref).toBe('/apps/accountability-partner')
    expect(slugs(projectStories)).not.toContain('accountability-partner')
  })
})

describe('deleted projects', () => {
  it('have no project page', () => {
    for (const deleted of ['trading-bot', 'ai-content-creator', 'social-media-pipeline', 'rag-system']) {
      expect(slugs(projectStories)).not.toContain(deleted)
    }
  })
})
