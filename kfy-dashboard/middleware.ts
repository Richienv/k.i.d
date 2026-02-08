import { NextRequest, NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || ''
  const url = request.nextUrl.clone()

  // Skip for localhost development, API routes, dashboard, static files
  if (
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/dashboard') ||
    url.pathname.startsWith('/builder') ||
    url.pathname.startsWith('/lp') ||
    url.pathname.startsWith('/p') ||
    url.pathname.startsWith('/_next') ||
    url.pathname.startsWith('/favicon') ||
    url.pathname === '/'
  ) {
    return NextResponse.next()
  }

  // In production: extract subdomain from hostname
  // e.g., sarah.kidforyou.id → subdomain = "sarah"
  const baseDomain = process.env.BASE_DOMAIN || 'kidforyou.id'
  
  if (hostname.endsWith(baseDomain) && hostname !== baseDomain && hostname !== `www.${baseDomain}`) {
    const subdomain = hostname.replace(`.${baseDomain}`, '')
    
    // Rewrite to the landing page route
    url.pathname = `/lp/${subdomain}${url.pathname === '/' ? '' : url.pathname}`
    return NextResponse.rewrite(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
