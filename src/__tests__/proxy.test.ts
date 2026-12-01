import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'
import { proxy } from '../proxy'

const visit = (path: string) => proxy(new NextRequest(`https://camilomartinez.co${path}`))
const forwardedTo = (path: string) => {
  const location = visit(path).headers.get('location')
  return location ? new URL(location).pathname : null
}

describe('old addresses', () => {
  it('sends /tools to the Work page, now that the Apps index it used to open is deleted', () => {
    expect(visit('/tools').status).toBe(301)
    expect(forwardedTo('/tools')).toBe('/projects')
  })

  it('still sends the two old dashboard addresses to the Fitness Dashboard', () => {
    expect(forwardedTo('/whoop-dashboard')).toBe('/apps/fitness-dashboard')
    expect(forwardedTo('/live-data')).toBe('/apps/fitness-dashboard')
  })

  it('sends the old Accountability Partner write-up address to the habits board', () => {
    expect(visit('/projects/accountability-partner').status).toBe(301)
    expect(forwardedTo('/projects/accountability-partner')).toBe('/apps/accountability-partner')
  })

  it('forwards nothing to a deleted page', () => {
    expect(forwardedTo('/tools/social-media-pipeline')).toBeNull()
    for (const old of ['/tools', '/whoop-dashboard', '/live-data']) {
      expect(forwardedTo(old)).not.toMatch(/^\/apps(\/(social-media-pipeline|think-clear|trading-bot))?$/)
    }
  })
})
