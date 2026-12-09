import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(process.cwd(), '.env') });

const TABLES = [
  'users',
  'minings',
  'plantations',
  'others',
  'criminal_cases',
  'validated_hotspots',
  'audit_logs',
  'map_sync_logs',
  'system_meta',
];

function createPool() {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error('DATABASE_URL tidak ditemukan di environment atau file .env');
  }
  const parsed = new URL(rawUrl);
  const wantsSsl =
    parsed.searchParams.get('sslmode') === 'require' ||
    parsed.hostname.includes('altare.global');
  parsed.searchParams.delete('sslmode');

  return new Pool({
    connectionString: parsed.toString(),
    ssl: wantsSsl ? { rejectUnauthorized: false } : undefined,
    max: 5,
    connectionTimeoutMillis: 15000,
  });
}

function parseTimestamp(doc) {
  const candidate = doc?.createdAt || doc?.timestamp || doc?.lastSyncAt || doc?.last_sync_time;
  if (!candidate) return null;
  const d = new Date(candidate);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

async function main() {
  const backupPath =
    process.argv[2] || path.join(process.cwd(), 'export', 'firestore-database-backup.json');
  if (!fs.existsSync(backupPath)) {
    throw new Error(`File backup tidak ditemukan: ${backupPath}`);
  }

  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  const collections = backup?.collections || {};
  const pool = createPool();

  try {
    for (const table of TABLES) {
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

    const summary = {};
    for (const [colName, docsMap] of Object.entries(collections)) {
      if (!TABLES.includes(colName)) {
        console.warn(`Melewati koleksi tidak dikenal: ${colName}`);
        continue;
      }

      const entries = Object.entries(docsMap || {});
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const batchSize = 200;
        for (let i = 0; i < entries.length; i += batchSize) {
          const batch = entries.slice(i, i + batchSize);
          const ids = [];
          const payloads = [];
          const createdAts = [];

          for (const [docId, docData] of batch) {
            ids.push(String(docId));
            payloads.push(JSON.stringify({ id: String(docId), ...docData }));
            createdAts.push(parseTimestamp(docData));
          }

          await client.query(
            `
            INSERT INTO "${colName}" (id, data, created_at, updated_at)
            SELECT * FROM UNNEST($1::text[], $2::jsonb[], $3::timestamptz[])
            AS t(id, data, created_at), LATERAL (SELECT NOW() AS updated_at) u
            ON CONFLICT (id) DO UPDATE SET
              data = EXCLUDED.data,
              created_at = COALESCE(EXCLUDED.created_at, "${colName}".created_at),
              updated_at = NOW();
            `,
            [ids, payloads, createdAts]
          );
        }
        await client.query('COMMIT');
        summary[colName] = entries.length;
        console.log(`Migrated ${colName}: ${entries.length} rows`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    console.log('Migration complete:', JSON.stringify(summary));
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Migration error:', err);
  process.exit(1);
});
