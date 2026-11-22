import { describe, expect, it } from 'vitest'
import { STAGES } from '@/data/signal-path'
import { SIGNAL_COPY, STAGE_FACTS, isDraftTagged, stageSubject } from '@/data/signal-path-copy'

describe('draft copy for the Signal path', () => {
  it('marks every string as draft until the owner answers the consulting questions', () => {
    const lines = [...Object.values(SIGNAL_COPY), ...Object.values(STAGE_FACTS)]
    expect(lines.length).toBeGreaterThan(8)
    for (const line of lines) {
      expect(['draft', 'final']).toContain(line.status)
      expect(line.text.trim().length).toBeGreaterThan(0)
    }
    expect(lines.filter((l) => l.status === 'final')).toEqual([])
  })

  it('has one fact line for every stage and no extras', () => {
    expect(Object.keys(STAGE_FACTS).sort()).toEqual(STAGES.map((s) => s.id).sort())
  })

  it('shows a tag for a draft line and none for a final line', () => {
    expect(isDraftTagged({ text: 'x', status: 'draft' })).toBe(true)
    expect(isDraftTagged({ text: 'x', status: 'final' })).toBe(false)
  })

  it('puts the stage in the mail subject in lower case', () => {
    expect(stageSubject('Pipelines')).toBe('AI implementation project: stuck at pipelines')
  })
})
