import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function shouldUseSsl(connectionString?: string): boolean {
  if (process.env['DB_SSL'] === 'true') return true;
  if (process.env['DB_SSL'] === 'false') return false;
  if (!connectionString) return false;
  if (connectionString.includes('sslmode=disable')) return false;
  const isLocal =
    connectionString.includes('127.0.0.1') ||
    connectionString.includes('localhost') ||
    connectionString.includes('/cloudsql/');
  return !isLocal;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const databaseUrl = process.env['DATABASE_URL']?.trim();
    const useSsl = shouldUseSsl(databaseUrl);

    global._postgresPool = databaseUrl
      ? new Pool({
          connectionString: databaseUrl,
          ssl: useSsl ? { rejectUnauthorized: false } : false,
          max: 10,
          connectionTimeoutMillis: 15000,
        })
      : new Pool({
          host: process.env['SQL_HOST'],
          user: process.env['SQL_USER'],
          password: process.env['SQL_PASSWORD'],
          database: process.env['SQL_DB_NAME'],
          ssl: useSsl ? { rejectUnauthorized: false } : false,
          max: 10,
          connectionTimeoutMillis: 15000,
        });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export let db = drizzle(pool, { schema });

export async function ensureDbConnection(): Promise<void> {
  const databaseUrl = process.env['DATABASE_URL']?.trim();
  const hasSqlHost = Boolean(
    process.env['SQL_HOST']?.trim() &&
      process.env['SQL_USER']?.trim() &&
      process.env['SQL_DB_NAME']?.trim(),
  );
  if (!databaseUrl || !hasSqlHost) return;

  try {
    await global._postgresPool!.query('SELECT 1');
  } catch (err: unknown) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    console.warn(
      `DATABASE_URL connection failed (${code || 'error'}); falling back to built-in SQL_HOST database.`,
    );
    const oldPool = global._postgresPool;
    const fallbackPool = new Pool({
      host: process.env['SQL_HOST'],
      user: process.env['SQL_USER'],
      password: process.env['SQL_PASSWORD'],
      database: process.env['SQL_DB_NAME'],
      ssl: shouldUseSsl(undefined) ? { rejectUnauthorized: false } : false,
      max: 10,
      connectionTimeoutMillis: 15000,
    });
    fallbackPool.on('error', (e) => {
      console.error('Unexpected error on idle SQL pool client:', e);
    });
    global._postgresPool = fallbackPool;
    db = drizzle(fallbackPool, { schema });
    if (oldPool) oldPool.end().catch(() => undefined);
  }
}
