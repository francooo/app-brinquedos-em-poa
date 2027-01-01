import type { Coordinates } from '@brinca/shared';
import * as Location from 'expo-location';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';

export type LocationOutcome = 'ok' | 'denied' | 'unavailable';

interface LocationValue {
  location: Coordinates | null;
  /** Pede permissão só quando a família escolhe ver o que está perto. */
  locate: () => Promise<LocationOutcome>;
}

const LocationContext = createContext<LocationValue>({ location: null, locate: async () => 'unavailable' });
export const useLocation = () => useContext(LocationContext);

/** A posição fica apenas na memória do aparelho: nunca é salva nem enviada à API. */
export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<Coordinates | null>(null);

  const locate = useCallback(async (): Promise<LocationOutcome> => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return 'denied';
      const position =
        (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 })) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
      return 'ok';
    } catch {
      return 'unavailable';
    }
  }, []);

  const value = useMemo(() => ({ location, locate }), [location, locate]);
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}
