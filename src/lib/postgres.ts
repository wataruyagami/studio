import { Pool } from 'pg';

export const ALLOWED_PG_TABLES = [
  'users',
  'minings',
  'plantations',
  'others',
  'criminal_cases',
  'validated_hotspots',
  'audit_logs',
  'map_sync_logs',
  'system_meta',
] as const;

export type PgTableName = (typeof ALLOWED_PG_TABLES)[number];

declare global {
  var __SENTINEL_PG_POOL__: Pool | undefined;
  var __SENTINEL_PG_SCHEMA_READY__: Promise<void> | undefined;
}

export function isValidPgTable(name: string): name is PgTableName {
  return (ALLOWED_PG_TABLES as readonly string[]).includes(name);
}

function buildPgPool(): Pool | null {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) return null;

  try {
    const parsed = new URL(rawUrl);
    const wantsSsl =
      parsed.searchParams.get('sslmode') === 'require' ||
      parsed.hostname.includes('altare.global');
    parsed.searchParams.delete('sslmode');

    return new Pool({
      connectionString: parsed.toString(),
      ssl: wantsSsl ? { rejectUnauthorized: false } : undefined,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
  } catch {
    return new Pool({
      connectionString: rawUrl,
      ssl: rawUrl.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined,
      max: 10,
      connectionTimeoutMillis: 10000,
    });
  }
}

export function getPgPool(): Pool | null {
  if (!globalThis.__SENTINEL_PG_POOL__) {
    const pool = buildPgPool();
    if (!pool) return null;
    globalThis.__SENTINEL_PG_POOL__ = pool;
  }
  return globalThis.__SENTINEL_PG_POOL__;
}

export async function ensurePgSchema(): Promise<void> {
  const pool = getPgPool();
  if (!pool) {
    throw new Error('DATABASE_URL belum dikonfigurasi.');
  }

  if (!globalThis.__SENTINEL_PG_SCHEMA_READY__) {
    globalThis.__SENTINEL_PG_SCHEMA_READY__ = (async () => {
      for (const table of ALLOWED_PG_TABLES) {
        await pool.query(`
          CREATE TABLE IF NOT EXISTS "${table}" (
            id TEXT PRIMARY KEY,
            data JSONB NOT NULL,
            created_at TIMESTAMPTZ,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );
          CREATE INDEX IF NOT EXISTS "idx_${table}_created_at" ON "${table}" (created_at DESC);
        `);
      }
    })().catch((err) => {
      globalThis.__SENTINEL_PG_SCHEMA_READY__ = undefined;
      throw err;
    });
  }

  await globalThis.__SENTINEL_PG_SCHEMA_READY__;
}
