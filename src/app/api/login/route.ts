
import {NextResponse} from 'next/server';
import {auth} from '@/firebase/server';

export async function POST(request: Request) {
  const {idToken} = await request.json();

  if (!idToken) {
    return NextResponse.json({error: 'idToken is required'}, {status: 400});
  }

  // Session expires in 14 days.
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
}
