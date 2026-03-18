import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

const intlMiddleware = createMiddleware(routing)

const LOCALES = ['en', 'ar'] as const
const AUTH_TOKEN_COOKIE = 'authToken'

/**
 * Proxy: auth first, then intl.
 * - If user has no token and path is not login/verify-email → redirect to login.
 * - If user has token and is on login/verify-email → redirect to home.
 * - Otherwise run next-intl for locale handling.
 */
export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const segments = pathname.split('/').filter(Boolean)
  const locale = segments[0]
  const isLocaleValid = LOCALES.includes(locale as (typeof LOCALES)[number])
  const effectiveLocale = isLocaleValid ? locale : 'en'
  const pathWithoutLocale = isLocaleValid
    ? segments.slice(1).join('/')
    : pathname.replace(/^\//, '') || ''
  const isLoginPage =
    pathWithoutLocale === 'login' || pathWithoutLocale.startsWith('login/')
  const hasToken = !!request.cookies.get(AUTH_TOKEN_COOKIE)?.value

  if (isLoginPage && hasToken) {
    return NextResponse.redirect(new URL(`/${effectiveLocale}`, request.url))
  }
  if (!isLoginPage && !hasToken) {
    return NextResponse.redirect(
      new URL(`/${effectiveLocale}/login`, request.url)
    )
  }

  return intlMiddleware(request)
}

// Next.js may invoke proxy as default export
export default proxy

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
}
