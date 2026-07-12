import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

export function proxy(_request: NextRequest) {
  return NextResponse.next()
}

export default proxy

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
}
