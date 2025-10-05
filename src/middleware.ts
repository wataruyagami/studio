'use server';

import {NextRequest, NextResponse} from 'next/server';
import type {User} from 'firebase/auth';
import {auth} from '@/firebase/server';

const PROTECTED_ROUTES = ['/dashboard', '/pertambangan', '/perkebunan', '/laporan-polisi', '/profile', '/users'];
const PUBLIC_ROUTES = ['/login', '/register'];

export async function middleware(request: NextRequest) {
  const {pathname} = request.nextUrl;
  const session = request.cookies.get('session');

  // If the user is trying to access a public route
  if (PUBLIC_ROUTES.some(path => pathname.startsWith(path))) {
    // If the user is logged in, redirect them to the dashboard
    if (session) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    // Otherwise, let them access the public route
    return NextResponse.next();
  }

  // If the user is trying to access a protected route
  if (PROTECTED_ROUTES.some(path => pathname.startsWith(path))) {
    // If the user is not logged in, redirect them to the login page
    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      return NextResponse.redirect(url);
    }
    // Otherwise, let them access the protected route
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
