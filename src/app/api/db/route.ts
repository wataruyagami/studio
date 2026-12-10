import { NextRequest, NextResponse } from 'next/server';
import { ensurePgSchema, getPgPool, isValidPgTable } from '@/lib/postgres';

export const dynamic = 'force-dynamic';

function isAuthorizedMutation(request: NextRequest): boolean {
  const sessionCookie = request.cookies.get('session')?.value;
  if (sessionCookie) return true;
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return process.env.NODE_ENV !== 'production';
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const table = searchParams.get('collection') || '';
    const id = searchParams.get('id');
    const limitParam = Math.min(parseInt(searchParams.get('limit') || '100', 10) || 100, 5000);

    if (!isValidPgTable(table)) {
      return NextResponse.json({ error: 'Invalid collection name' }, { status: 400 });
    }

    const pool = getPgPool();
    if (!pool) {
      return NextResponse.json({ error: 'DATABASE_URL not configured' }, { status: 500 });
    }
    await ensurePgSchema();

    if (id) {
      const res = await pool.query(`SELECT id, data FROM "${table}" WHERE id = $1 LIMIT 1`, [id]);
      if (res.rows.length === 0) {
        return NextResponse.json({ item: null }, { status: 404 });
      }
      return NextResponse.json({ item: { id: res.rows[0].id, ...res.rows[0].data } });
    }

    const res = await pool.query(
      `SELECT id, data FROM "${table}" ORDER BY created_at DESC NULLS LAST, updated_at DESC LIMIT $1`,
      [limitParam]
    );
    const items = res.rows.map((r) => ({ id: r.id, ...r.data }));
    return NextResponse.json({ collection: table, count: items.length, items });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Query error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isAuthorizedMutation(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const table = String(body?.collection || '');
    const id = String(body?.id || body?.data?.id || crypto.randomUUID());
    const data = body?.data && typeof body.data === 'object' ? body.data : {};

    if (!isValidPgTable(table)) {
      return NextResponse.json({ error: 'Invalid collection name' }, { status: 400 });
    }

    const pool = getPgPool();
    if (!pool) {
      return NextResponse.json({ error: 'DATABASE_URL not configured' }, { status: 500 });
    }
    await ensurePgSchema();

    const payload = { id, ...data };
    await pool.query(
      `
      INSERT INTO "${table}" (id, data, created_at, updated_at)
      VALUES ($1, $2::jsonb, NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET
        data = "${table}".data || EXCLUDED.data,
        updated_at = NOW()
      `,
      [id, JSON.stringify(payload)]
    );

    return NextResponse.json({ ok: true, id, item: payload }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Insert error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isAuthorizedMutation(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const table = searchParams.get('collection') || '';
    const id = searchParams.get('id') || '';

    if (!isValidPgTable(table) || !id) {
      return NextResponse.json({ error: 'collection and id are required' }, { status: 400 });
    }

    const pool = getPgPool();
    if (!pool) {
      return NextResponse.json({ error: 'DATABASE_URL not configured' }, { status: 500 });
    }
    await ensurePgSchema();

    await pool.query(`DELETE FROM "${table}" WHERE id = $1`, [id]);
    return NextResponse.json({ ok: true, id });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Delete error' }, { status: 500 });
  }
}
