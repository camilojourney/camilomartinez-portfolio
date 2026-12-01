import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => vi.fn())
const upsertUserWithTokens = vi.hoisted(() => vi.fn())

vi.mock('@/lib/auth', () => ({ auth }))
vi.mock('@/lib/db/strava-database', () => ({ stravaUserService: { upsertUserWithTokens } }))

import { GET as authorize } from '../authorize/route'
import { GET as callback } from '../callback/route'

const SITE = 'https://portfolio.test'
const owner = { user: { user_id: 1, email: 'owner@example.com' } }
const stranger = { user: { user_id: 2, email: 'stranger@example.com' } }
const fetchMock = vi.fn()

function callbackRequest() {
  return new NextRequest(`${SITE}/api/auth/strava/callback?code=abc&state=s1`, {
    headers: { cookie: 'strava_oauth_state=s1' },
  })
}

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('NEXTAUTH_URL', SITE)
  vi.stubEnv('ADMIN_EMAILS', 'owner@example.com')
  vi.stubEnv('ADMIN_USER_IDS', '')
  vi.stubEnv('STRAVA_CLIENT_ID', 'client')
  vi.stubEnv('STRAVA_CLIENT_SECRET', 'secret')
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockResolvedValue(new Response(JSON.stringify({
    access_token: 'a', refresh_token: 'r', expires_at: 2_000_000_000, scope: 'read',
    athlete: { id: 7, firstname: 'Camilo', lastname: 'Martinez' },
  }), { status: 200 }))
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('Strava connect is for the owner only', () => {
  it.each([['nobody signed in', null], ['another account', stranger]])(
    'does not start the connection with %s',
    async (_label, session) => {
      auth.mockResolvedValue(session)
      const response = await authorize(new NextRequest(`${SITE}/api/auth/strava/authorize`))
      expect(response.headers.get('location')).toBe(`${SITE}/auth/error?error=AccessDenied`)
    },
  )

  it('sends the owner on to Strava', async () => {
    auth.mockResolvedValue(owner)
    const response = await authorize(new NextRequest(`${SITE}/api/auth/strava/authorize`))
    expect(response.headers.get('location')).toMatch(/^https:\/\/www\.strava\.com\/oauth\/authorize\?/)
  })

  it.each([['nobody signed in', null], ['another account', stranger]])(
    'saves nothing when the callback arrives with %s',
    async (_label, session) => {
      auth.mockResolvedValue(session)
      const response = await callback(callbackRequest())
      expect(response.headers.get('location')).toBe(`${SITE}/auth/error?error=AccessDenied`)
      expect(fetchMock).not.toHaveBeenCalled()
      expect(upsertUserWithTokens).not.toHaveBeenCalled()
    },
  )

  it('saves the tokens when the owner completes the connection', async () => {
    auth.mockResolvedValue(owner)
    const response = await callback(callbackRequest())
    expect(upsertUserWithTokens).toHaveBeenCalledOnce()
    expect(response.headers.get('location')).toContain('strava_connected=true')
  })
})
