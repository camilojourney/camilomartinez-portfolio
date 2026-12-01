/**
 * Who the owner is: the one person allowed to sign in and to connect accounts.
 *
 * ADMIN_EMAILS and ADMIN_USER_IDS list the owner's WHOOP account email and WHOOP user id,
 * comma separated. Where neither is set nobody is the owner, so a deployment that
 * forgot them refuses every sign-in. Local development is the one exception.
 */
export interface Identity {
  email?: string | null
  id?: string | number | null
}

function listed(raw: string | undefined): string[] {
  return (raw ?? '').split(',').map((value) => value.trim().toLowerCase()).filter(Boolean)
}

export function isOwner({ email, id }: Identity): boolean {
  const emails = listed(process.env.ADMIN_EMAILS)
  const ids = listed(process.env.ADMIN_USER_IDS)
  if (emails.length === 0 && ids.length === 0) return process.env.NODE_ENV === 'development'

  const givenEmail = email?.trim().toLowerCase()
  const givenId = id == null ? '' : String(id).trim().toLowerCase()
  return Boolean((givenEmail && emails.includes(givenEmail)) || (givenId && ids.includes(givenId)))
}
