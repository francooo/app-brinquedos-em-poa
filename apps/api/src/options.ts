import { createGoogleVerifier } from './account/google';
import type { AppOptions } from './app';
import type { Db } from './db/client';
import { createMapsSearch } from './discovery/maps';
import { createAddressFinder, createStreetFinder, fetchCityMap } from './discovery/osm';
import { runDiscovery } from './discovery/run';
import { fetchForecast } from './weather';

/** Os lugares gratuitos não exigem chave; os pagos só são buscados com a do Firecrawl. */
export function optionsFromEnv(db: Db): AppOptions {
  const { CURATOR_TOKEN, CRON_SECRET, FIRECRAWL_API_KEY, GOOGLE_WEB_CLIENT_ID, PRIVACY_CONTACT } = process.env;
  return {
    curatorToken: CURATOR_TOKEN,
    cronSecret: CRON_SECRET,
    verifyGoogle: GOOGLE_WEB_CLIENT_ID ? createGoogleVerifier(GOOGLE_WEB_CLIENT_ID) : undefined,
    findAddress: createAddressFinder(),
    privacyContact: PRIVACY_CONTACT,
    forecast: () => fetchForecast(),
    discover: () =>
      runDiscovery(db, {
        cityMap: fetchCityMap,
        maps: FIRECRAWL_API_KEY ? createMapsSearch(FIRECRAWL_API_KEY) : undefined,
        findStreet: createStreetFinder(),
      }),
  };
}
