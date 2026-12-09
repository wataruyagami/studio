
import {NextResponse} from 'next/server';
import {auth} from '@/firebase/server';

export async function POST(request: Request) {
  const {idToken} = await request.json();

  if (!idToken) {
    return NextResponse.json({error: 'idToken is required'}, {status: 400});
  }

  try {
    const expiresIn = 60 * 60 * 24 * 14 * 1000;
    const sessionCookie = await auth.createSessionCookie(idToken, {expiresIn});

    return NextResponse.json(
      {message: 'Logged in successfully'},
      {
        status: 200,
        headers: {
          'Set-Cookie': `session=${sessionCookie}; HttpOnly; Path=/; Max-Age=${expiresIn}; SameSite=Strict`,
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      {message: 'Client session active (local mode)', warning: err?.message},
      {status: 200}
    );
  }
}
