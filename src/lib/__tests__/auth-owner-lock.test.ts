import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type SignIn = (args: { profile?: Record<string, unknown> }) => boolean | Promise<boolean>
type Config = { pages: Record<string, string>; callbacks: { signIn: SignIn } }

const captured = vi.hoisted(() => ({ config: undefined as unknown }))
const upsertUserWithTokens = vi.hoisted(() => vi.fn())

vi.mock('next-auth', () => ({
  default: (config: unknown) => {
    captured.config = config
    return { handlers: {}, signIn: vi.fn(), signOut: vi.fn(), auth: vi.fn() }
  },
}))
vi.mock('@/lib/db/whoop-database', () => ({
  WhoopDatabaseService: class { upsertUserWithTokens = upsertUserWithTokens },
}))
vi.mock('@/lib/services/token-refresh-service', () => ({ TokenRefreshService: class {} }))

async function config(): Promise<Config> {
  await import('../auth')
  return captured.config as Config
}

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('ADMIN_EMAILS', 'owner@example.com')
  vi.stubEnv('ADMIN_USER_IDS', '')
})
afterEach(() => vi.unstubAllEnvs())

describe('WHOOP sign-in', () => {
  it('lets the owner in', async () => {
    const { callbacks } = await config()
    expect(await callbacks.signIn({ profile: { user_id: 1, email: 'owner@example.com' } })).toBe(true)
  })

  it('refuses any other WHOOP account before anything is saved', async () => {
    const { callbacks } = await config()
    expect(await callbacks.signIn({ profile: { user_id: 2, email: 'stranger@example.com' } })).toBe(false)
    expect(await callbacks.signIn({})).toBe(false)
    expect(upsertUserWithTokens).not.toHaveBeenCalled()
  })

  it('sends a refused or failed sign-in to the error page', async () => {
    const { pages } = await config()
    expect(pages).toEqual({ signIn: '/signin', error: '/auth/error' })
  })
})
