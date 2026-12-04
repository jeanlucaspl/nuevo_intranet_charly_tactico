import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get('ct_session')?.value

  // Redirige / → /admin o /login según sesión
  if (pathname === '/') {
    return NextResponse.redirect(new URL(token ? '/admin' : '/login', request.url))
  }

  // Protege /admin
  if (pathname.startsWith('/admin') && !token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Si ya está logueado no puede volver al login
  if (pathname === '/login' && token) {
    return NextResponse.redirect(new URL('/admin', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/', '/admin/:path*', '/login'],
}
