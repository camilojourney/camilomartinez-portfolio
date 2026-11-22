import { describe, expect, it } from 'vitest'
import { MAILTO } from '@/lib/site'

describe('mail links', () => {
  it('keeps the existing roles link byte for byte', () => {
    expect(MAILTO).toBe('mailto:juancamilomabe@gmail.com?subject=AI%20Engineer%20Opportunity')
  })
})
