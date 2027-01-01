import type { AppOptions } from './app';
import type { Db } from './db/client';
import { createMapsSearch } from './discovery/maps';
import { createStreetFinder, fetchCityMap } from './discovery/osm';
import { runDiscovery } from './discovery/run';

/** Os lugares gratuitos não exigem chave; os pagos só são buscados com a do Firecrawl. */
export function optionsFromEnv(db: Db): AppOptions {
  const { CURATOR_TOKEN, CRON_SECRET, FIRECRAWL_API_KEY } = process.env;
  return {
    curatorToken: CURATOR_TOKEN,
    cronSecret: CRON_SECRET,
    discover: () =>
      runDiscovery(db, {
        cityMap: fetchCityMap,
        maps: FIRECRAWL_API_KEY ? createMapsSearch(FIRECRAWL_API_KEY) : undefined,
        findStreet: createStreetFinder(),
      }),
  };
}
