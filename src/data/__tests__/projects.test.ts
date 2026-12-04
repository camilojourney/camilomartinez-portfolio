import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { otherProjects, projectStories, selectedProjects } from '@/data/projects'

const slugs = (stories: { slug: string }[]) => stories.map((story) => story.slug)

describe('the Work page shelves', () => {
  it('opens with only the six board projects', () => {
    expect(slugs(selectedProjects)).toEqual([
      'invoz-ai',
      'syncloom',
      'pilaster',
      'fitness-dashboard',
      'job-tracker',
      'elucy',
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
      'data-analytics-portfolio',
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

describe('every project page', () => {
  it('has a line under the title, an introduction and at least one thing that was built', () => {
    for (const story of projectStories) {
      expect(story.promise.length, story.slug).toBeGreaterThan(20)
      expect(story.bullets.length, story.slug).toBeGreaterThanOrEqual(2)
    }
  })

  it('names its sections the same way on every page', () => {
    for (const story of projectStories) {
      for (const section of story.sections) expect(['The problem', 'How it works', 'Stack'], story.slug).toContain(section.heading)
    }
  })

  it('gives a page its own line under the title only when that line says something the shelf line does not', () => {
    for (const story of projectStories.filter((entry) => entry.headline !== undefined)) {
      expect(story.headline!.length, story.slug).toBeGreaterThan(20)
      expect(story.headline, story.slug).not.toBe(story.promise)
    }
  })

  it('ends with at most one closing part: a heading of its own and a single paragraph', () => {
    for (const story of projectStories.filter((entry) => entry.closing)) {
      const { heading, items, list } = story.closing!
      expect(['The problem', 'How it works', 'Stack'], story.slug).not.toContain(heading)
      expect(items, story.slug).toHaveLength(1)
      expect(items[0]!.length, story.slug).toBeGreaterThan(20)
      expect(list, story.slug).toBe(false)
    }
  })

  it('opens the eight other-shelf pages the owner approved on 2026-12-03 with their own line and a closing part', () => {
    const approved = ['uber-nyc-dashboard', 'nlp-data-science', 'interactive-chatbot', 'genpeli', 'ai-advisor-board', 'focus-time', 'astoria-conquest', 'hrv-research']
    for (const slug of approved) {
      const story = projectStories.find((entry) => entry.slug === slug)
      expect(story?.headline, slug).toBeTruthy()
      expect(story?.closing, slug).toBeTruthy()
      // The introduction and the two things built, as approved.
      expect(story?.bullets, slug).toHaveLength(3)
    }
  })

  it('links only to pages and files that exist on this site, or to another site', () => {
    const pages = projectStories.map((story) => `/projects/${story.slug}`)
    for (const story of projectStories) {
      const href = story.link?.href
      if (!href || href.startsWith('https://')) continue
      const path = href.split('#')[0]!
      const exists =
        pages.includes(path) ||
        existsSync(join(process.cwd(), 'public', path)) ||
        existsSync(join(process.cwd(), 'src', 'app', '(main)', path, 'page.tsx'))
      expect(exists, `${story.slug} links to ${href}`).toBe(true)
    }
  })

  it('knows the real size of every screenshot, so each is framed in its own shape', () => {
    for (const story of projectStories.filter((entry) => !entry.artwork)) {
      // A PNG states its width and height at bytes 16 to 24.
      const file = readFileSync(join(process.cwd(), 'public', story.previewImage))
      expect(story.previewSize, story.previewImage).toEqual([file.readUInt32BE(16), file.readUInt32BE(20)])
    }
  })

  it('uses the approved artwork for both shelves, with the analytics overview keeping its screenshot', () => {
    const approved = [...selectedProjects, ...otherProjects].filter((story) => story.slug !== 'data-analytics-portfolio')
    expect(approved).toHaveLength(15)
    expect(approved.every((story) => story.artwork)).toBe(true)
    expect(approved.every((story) => story.previewImage.endsWith('.webp'))).toBe(true)
    expect(approved.every((story) => story.previewSize[0] === 1500 && story.previewSize[1] === 844)).toBe(true)
    expect(projectStories.find((story) => story.slug === 'data-analytics-portfolio')?.artwork).toBe(false)
  })
})

describe('deleted projects', () => {
  it('have no project page', () => {
    for (const deleted of ['trading-bot', 'ai-content-creator', 'social-media-pipeline', 'rag-system']) {
      expect(slugs(projectStories)).not.toContain(deleted)
    }
  })
})
