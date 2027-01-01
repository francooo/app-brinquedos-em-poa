import type { AppOptions } from './app';
import type { Db } from './db/client';
import { createFirecrawlSearch } from './discovery/firecrawl';
import { createGeocoder } from './discovery/geocode';
import { runDiscovery } from './discovery/run';

/** Recursos opcionais só ligam quando o segredo correspondente existe. */
export function optionsFromEnv(db: Db): AppOptions {
  const { CURATOR_TOKEN, CRON_SECRET, FIRECRAWL_API_KEY } = process.env;
  return {
    curatorToken: CURATOR_TOKEN,
    cronSecret: CRON_SECRET,
    discover: FIRECRAWL_API_KEY
      ? () => runDiscovery(db, { search: createFirecrawlSearch(FIRECRAWL_API_KEY), geocode: createGeocoder() })
      : undefined,
  };
}
