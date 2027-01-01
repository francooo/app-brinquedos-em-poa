import { getRequestListener } from '@hono/node-server';
import { createApp } from './app';
import { createDb } from './db/client';
import { requireEnv } from './env';

const { db } = createDb(requireEnv('DATABASE_URL'));

export default getRequestListener(createApp(db).fetch);
