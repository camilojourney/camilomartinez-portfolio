import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { KNOWLEDGE_BASE } from '@/data/knowledge'
import { IDENTITY, OPEN_TO } from '@/lib/site'

describe("what the site's chat is told about the owner", () => {
  it('opens with the profile identity and the roles he is open to', () => {
    expect(KNOWLEDGE_BASE).toContain(IDENTITY)
    expect(KNOWLEDGE_BASE).toContain(OPEN_TO)
  })

  it('carries his education and both jobs', () => {
    for (const fact of [
      'MS in Business Analytics, Baruch College',
      'BS in Petroleum Engineering, Universidad Industrial de Santander',
      'Data Research Analyst, Torre.ai',
      'Co-Founder, CPS Technology',
    ]) {
      expect(KNOWLEDGE_BASE).toContain(fact)
    }
  })

  it('holds none of the retired claims', () => {
    for (const retired of [
      /AI Engineer/i,
      /ML Engineer/i,
      /46 papers/i,
      /production/i,
      /multi-agent/i,
      /\bRAG\b/,
      /fine-tun/i,
      /\bNLP\b/,
      /Astoria/i,
      /bartend/i,
      /full-stack/i,
      /Juan Camilo/,
    ]) {
      expect(KNOWLEDGE_BASE).not.toMatch(retired)
    }
  })

  it('never counts the self-directed projects as a job', () => {
    expect(KNOWLEDGE_BASE).toContain('self-directed')
    expect(KNOWLEDGE_BASE).not.toMatch(/years of (professional )?experience/i)
  })

  it('is the generated copy of the notes, not a hand edit', () => {
    expect(() => execFileSync('node', ['scripts/generate-knowledge.mjs', '--check'], { stdio: 'pipe' })).not.toThrow()
  })
})
