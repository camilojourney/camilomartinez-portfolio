import { describe, expect, it } from 'vitest'
import * as heroCopy from '@/data/hero-copy'
import { HERO_PROBLEM_LINE, isDraftTagged } from '@/data/hero-copy'

describe('draft copy for the home hero', () => {
  it('keeps the placeholder line a draft until the owner replaces it', () => {
    expect(HERO_PROBLEM_LINE.status).toBe('draft')
    expect(HERO_PROBLEM_LINE.text.trim().length).toBeGreaterThan(0)
  })

  it('holds exactly one copy line: the hero carries no other draft wording', () => {
    const lines = Object.values(heroCopy).filter(
      (value) => typeof value === 'object' && value !== null && 'status' in value && 'text' in value,
    )
    expect(lines).toEqual([HERO_PROBLEM_LINE])
  })

  it('shows a tag for a draft line and none for a final line', () => {
    expect(isDraftTagged({ text: 'x', status: 'draft' })).toBe(true)
    expect(isDraftTagged({ text: 'x', status: 'final' })).toBe(false)
  })
})
