import { afterEach, describe, expect, it, vi } from 'vitest'
import { isOwner } from '../owner'

afterEach(() => vi.unstubAllEnvs())

describe('isOwner', () => {
  it('knows the owner by the listed WHOOP email, whatever its case', () => {
    vi.stubEnv('ADMIN_EMAILS', 'Owner@Example.com, second@example.com')
    expect(isOwner({ email: 'owner@example.com' })).toBe(true)
    expect(isOwner({ email: 'SECOND@example.com' })).toBe(true)
    expect(isOwner({ email: 'stranger@example.com' })).toBe(false)
  })

  it('knows the owner by the listed WHOOP user id', () => {
    vi.stubEnv('ADMIN_USER_IDS', '12345')
    expect(isOwner({ id: 12345 })).toBe(true)
    expect(isOwner({ id: '12345', email: 'anyone@example.com' })).toBe(true)
    expect(isOwner({ id: 54321 })).toBe(false)
  })

  it('refuses an account with no email and no id', () => {
    vi.stubEnv('ADMIN_EMAILS', 'owner@example.com')
    expect(isOwner({})).toBe(false)
    expect(isOwner({ email: '', id: null })).toBe(false)
  })

  it('refuses everyone on a deployment where no owner is listed', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('ADMIN_EMAILS', '')
    vi.stubEnv('ADMIN_USER_IDS', '')
    expect(isOwner({ email: 'owner@example.com', id: 12345 })).toBe(false)
  })

  it('lets a local developer in when no owner is listed', () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('ADMIN_EMAILS', '')
    vi.stubEnv('ADMIN_USER_IDS', '')
    expect(isOwner({ email: 'dev@example.com' })).toBe(true)
  })
})
