import { serve } from '@hono/node-server';
import { createApp } from './app';
import { createDb } from './db/client';
import { requireEnv } from './env';
import { optionsFromEnv } from './options';

const { db } = createDb(requireEnv('DATABASE_URL'));
serve({ fetch: createApp(db, optionsFromEnv(db)).fetch, port: 3333 }, ({ port }) => console.log(`API em http://localhost:${port}`));
