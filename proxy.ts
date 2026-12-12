import { NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  const isAdminPage = request.nextUrl.pathname.startsWith('/admin');
  const isAdminApi = request.nextUrl.pathname.startsWith('/api/admin');
  if ((!isAdminPage && !isAdminApi) || request.nextUrl.pathname === '/admin/login' || request.nextUrl.pathname === '/admin/forgot-password' || request.nextUrl.pathname === '/admin/reset-password') return NextResponse.next();
  const hasSessionCookie = request.cookies.has('better-auth.session_token') || request.cookies.has('__Secure-better-auth.session_token');
  if (!hasSessionCookie) {
    if (isAdminApi) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401, headers: { 'Cache-Control': 'private, no-store' } });
    const loginUrl = new URL('/admin/login', request.url);
    loginUrl.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }
  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
