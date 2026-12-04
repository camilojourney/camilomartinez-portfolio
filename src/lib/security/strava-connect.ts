import { NextRequest, NextResponse } from 'next/server';
import { hasOwnerSession } from '@/lib/security/route-auth';

/** The site's own address, which Strava sends the visitor back to. */
export function siteUrl(request: NextRequest): string {
  const configured = process.env.NEXTAUTH_URL || process.env.VERCEL_URL;
  if (configured) {
    return configured.startsWith('http') ? configured : `https://${configured}`;
  }
  return request.nextUrl.origin;
}

/**
 * Only the signed-in owner may connect a Strava account.
 * Returns the redirect that turns anyone else away, or null for the owner.
 */
export async function refuseUnlessOwner(baseUrl: string): Promise<NextResponse | null> {
  if (await hasOwnerSession()) return null;
  return NextResponse.redirect(`${baseUrl}/auth/error?error=AccessDenied`);
}
