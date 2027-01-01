import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export function createDb(connectionString: string) {
  const pool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 8_000 });
  // Sem este ouvinte, uma conexão ociosa encerrada pelo servidor derruba o processo.
  pool.on('error', (error) => console.error('conexão ociosa encerrada:', error.message));
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}

export type Db = ReturnType<typeof createDb>['db'];
