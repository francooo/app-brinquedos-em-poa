import { getRequestListener } from '@hono/node-server';
import { createApp } from './app';
import { createDb } from './db/client';
import { requireEnv } from './env';
import { optionsFromEnv } from './options';

const { db } = createDb(requireEnv('DATABASE_URL'));

export default getRequestListener(createApp(db, optionsFromEnv(db)).fetch);
