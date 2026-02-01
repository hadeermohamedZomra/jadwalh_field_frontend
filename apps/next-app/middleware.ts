// Temporarily disabled to test if route works without middleware
// import createMiddleware from 'next-intl/middleware'
// import { routing } from './i18n/routing'

// export default createMiddleware(routing)

// export const config = {
//   matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
// }

// Temporary: Just pass through to test routing
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  console.log('🔍 [TEST] Middleware running for:', request.nextUrl.pathname)
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
}
