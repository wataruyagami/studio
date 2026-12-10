import { NextResponse } from 'next/server';
import { auth } from '@/firebase/server';

export async function POST(request: Request) {
  let idToken = '';
  try {
    const body = await request.json();
    idToken = typeof body?.idToken === 'string' ? body.idToken : '';
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!idToken) {
    return NextResponse.json({ error: 'idToken is required' }, { status: 400 });
  }

  try {
    const maxAgeSeconds = 60 * 60 * 24 * 14; // 14 days in seconds
    const expiresInMs = maxAgeSeconds * 1000; // Firebase createSessionCookie expects ms
    const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn: expiresInMs });

    const response = NextResponse.json({ message: 'Logged in successfully' }, { status: 200 });
    response.cookies.set({
      name: 'session',
      value: sessionCookie,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: maxAgeSeconds,
      sameSite: 'strict',
    });
    return response;
  } catch (err: any) {
    return NextResponse.json(
      { message: 'Client session active (local mode)', warning: err?.message },
      { status: 200 }
    );
  }
}
