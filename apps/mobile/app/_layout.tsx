import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { PlusJakartaSans_500Medium, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useFavoritesSync } from '../src/account';
import { CelebrationProvider } from '../src/components/Celebration';
import { ToastProvider } from '../src/components/Toast';
import { LocationProvider } from '../src/hooks/useLocation';
import { useReminderTap } from '../src/reminder';
import { loadState } from '../src/state/app';
import { colors } from '../src/theme/tokens';

void SplashScreen.preventAutoHideAsync();

const WEEK = 7 * 24 * 60 * 60 * 1000;
const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: WEEK, staleTime: 60_000, retry: 1 } } });
const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'brinca_cache' });

/** O que roda em segundo plano enquanto o app está aberto. */
function Background() {
  useFavoritesSync();
  useReminderTap();
  return null;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_800ExtraBold,
  });
  const [stateLoaded, setStateLoaded] = useState(false);
  const ready = (loaded || error !== null) && stateLoaded;

  useEffect(() => {
    void loadState().then(() => setStateLoaded(true));
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: WEEK, buster: '2' }}>
      <StatusBar style="dark" />
      <LocationProvider>
        <ToastProvider>
          <CelebrationProvider>
            <Background />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream } }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="boas-vindas" options={{ animation: 'fade' }} />
              <Stack.Screen name="lugar/[id]" options={{ animation: 'slide_from_right' }} />
            </Stack>
          </CelebrationProvider>
        </ToastProvider>
      </LocationProvider>
    </PersistQueryClientProvider>
  );
}
