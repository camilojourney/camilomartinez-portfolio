import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { EMAIL, MAILTO, PHONE, PHONE_SHOWN } from '@/lib/site'

describe('mail links', () => {
  it('keeps the existing roles link byte for byte', () => {
    expect(MAILTO).toBe('mailto:juancamilomabe@gmail.com?subject=AI%20Engineer%20Opportunity')
  })
})

describe('the contact card', () => {
  const card = readFileSync(join(process.cwd(), 'public', 'juan-camilo-martinez-contact.vcf'), 'utf8')

  it('shows the phone number and email that the contact file saves', () => {
    expect(card).toContain(`TEL;TYPE=CELL:${PHONE}`)
    expect(card).toContain(`EMAIL;TYPE=INTERNET:${EMAIL}`)
  })

  it('prints the phone number in a readable form of the same digits', () => {
    expect(PHONE_SHOWN.replace(/ /g, '')).toBe(PHONE)
  })
})
