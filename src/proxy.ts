import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Old addresses that still forward. Keep `config.matcher` below in step: a path it does not list never gets here.
  const redirects: Record<string, string> = {
    '/whoop-dashboard': '/apps/fitness-dashboard',
    '/live-data': '/apps/fitness-dashboard',
    '/tools': '/projects',
    // The Accountability Partner write-up is gone: the project is the habits board itself.
    '/projects/accountability-partner': '/apps/accountability-partner',
  }

  const redirectTo = redirects[pathname]
  if (redirectTo) {
    const url = request.nextUrl.clone()
    url.pathname = redirectTo
    return NextResponse.redirect(url, 301)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/whoop-dashboard',
    '/live-data',
    '/tools',
    '/projects/accountability-partner',
  ],
}
