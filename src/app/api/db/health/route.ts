import { NextResponse } from 'next/server';
import { ALLOWED_PG_TABLES, ensurePgSchema, getPgPool } from '@/lib/postgres';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const pool = getPgPool();
    if (!pool) {
      return NextResponse.json(
        { connected: false, error: 'DATABASE_URL belum dikonfigurasi' },
        { status: 500 }
      );
    }

    await ensurePgSchema();
    const versionRes = await pool.query('SELECT current_database() AS db, current_user AS usr, NOW() AS now');
    const counts: Record<string, number> = {};

    for (const table of ALLOWED_PG_TABLES) {
      const r = await pool.query(`SELECT COUNT(*)::int AS cnt FROM "${table}"`);
      counts[table] = r.rows[0]?.cnt ?? 0;
    }

    return NextResponse.json({
      connected: true,
      database: versionRes.rows[0]?.db,
      user: versionRes.rows[0]?.usr,
      serverTime: versionRes.rows[0]?.now,
      counts,
    });
  } catch (error: any) {
    return NextResponse.json(
      { connected: false, error: error?.message || 'Database connection failed' },
      { status: 500 }
    );
  }
}
