import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createDb } from '../src/db/client';
import { requireEnv } from '../src/env';

const { db, close } = createDb(requireEnv('DATABASE_URL'));
try {
  await migrate(db, { migrationsFolder: 'drizzle' });
  console.log('Migrações aplicadas.');
} finally {
  await close();
}
