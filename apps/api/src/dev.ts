import { serve } from '@hono/node-server';
import { createApp } from './app';
import { createDb } from './db/client';
import { requireEnv } from './env';

const { db } = createDb(requireEnv('DATABASE_URL'));
serve({ fetch: createApp(db).fetch, port: 3333 }, ({ port }) => console.log(`API em http://localhost:${port}`));
