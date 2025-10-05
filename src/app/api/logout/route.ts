
import {NextResponse} from 'next/server';

export async function POST(request: Request) {
  return NextResponse.json(
    {message: 'Logged out successfully'},
    {
      status: 200,
      headers: {
        'Set-Cookie': `session=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict`,
      },
    }
  );
}
