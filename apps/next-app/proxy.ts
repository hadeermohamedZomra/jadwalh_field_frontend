import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

const AUTH_TOKEN_COOKIE = 'authToken'

const PUBLIC_PATHS = ['/login', '/login/verify-email']

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))
  const hasToken = !!request.cookies.get(AUTH_TOKEN_COOKIE)?.value

  if (isPublic && hasToken) {
    return NextResponse.redirect(new URL('/', request.url))
  }
  if (!isPublic && !hasToken) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export default proxy

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
}