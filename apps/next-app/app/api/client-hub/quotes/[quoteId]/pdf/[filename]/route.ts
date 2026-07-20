import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

const AUTH_TOKEN_COOKIE = 'clienthubAuthToken'

function sanitizePdfFilename(raw: string): string {
  const base = raw.replace(/\.pdf$/i, '').replace(/[^\w\-]+/g, '_').trim()
  return `${base || 'quote'}.pdf`
}

/**
 * Proxies the client-hub quote PDF so the browser URL ends with `{number}.pdf`.
 * Chrome's PDF viewer uses that path segment as the Save As filename.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ quoteId: string; filename: string }> },
) {
  const { quoteId, filename } = await context.params
  const tenant = request.nextUrl.searchParams.get('tenant')?.trim()
  const lang = request.nextUrl.searchParams.get('lang')?.trim() ?? ''
  const safeName = sanitizePdfFilename(filename || 'quote.pdf')

  const cookieStore = await cookies()
  const token =
    cookieStore.get(AUTH_TOKEN_COOKIE)?.value ||
    request.nextUrl.searchParams.get('token')?.trim() ||
    ''

  if (!token || !tenant || !quoteId) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const apiBase = (
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    ''
  ).replace(/\/$/, '')

  if (!apiBase) {
    return NextResponse.json({ message: 'API base not configured' }, { status: 500 })
  }

  const upstream = new URL(
    `${apiBase}/${encodeURIComponent(tenant)}/client-hub/quotes/${encodeURIComponent(quoteId)}/pdf`,
  )
  if (lang) upstream.searchParams.set('lang', lang)
  upstream.searchParams.set('_', String(Date.now()))

  const upstreamRes = await fetch(upstream.toString(), {
    headers: {
      Accept: 'application/pdf',
      Authorization: `Bearer ${token}`,
      ...(lang ? { 'Accept-Language': lang } : {}),
    },
    cache: 'no-store',
  })

  if (!upstreamRes.ok) {
    return NextResponse.json(
      { message: 'Failed to fetch quote PDF' },
      { status: upstreamRes.status },
    )
  }

  const buffer = await upstreamRes.arrayBuffer()
  const contentType =
    upstreamRes.headers.get('content-type') || 'application/pdf'

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
      'Cache-Control': 'private, no-store',
    },
  })
}
