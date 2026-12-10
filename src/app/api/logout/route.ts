
import {NextResponse} from 'next/server';

export async function POST(request: Request) {
  // Instructs the browser to clear the session cookie.
  const response = NextResponse.json(
    {message: 'Logged out successfully'},
    {status: 200}
  );

  response.cookies.set({
    name: 'session',
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0, // Expire immediately
    sameSite: 'strict',
  });

  return response;
}
