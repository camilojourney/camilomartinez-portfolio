import { describe, expect, it } from 'vitest'
import { EMAIL, MAILTO, mailtoWithSubject } from '@/lib/site'

describe('mail links', () => {
  it('keeps the existing roles link byte for byte', () => {
    expect(MAILTO).toBe('mailto:juancamilomabe@gmail.com?subject=AI%20Engineer%20Opportunity')
  })

  it('encodes spaces and colons in a subject so a mail client reads it whole', () => {
    expect(mailtoWithSubject('AI implementation project: stuck at pipelines')).toBe(
      `mailto:${EMAIL}?subject=AI%20implementation%20project%3A%20stuck%20at%20pipelines`,
    )
  })
})
