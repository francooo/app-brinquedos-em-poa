import type { ExpoConfig } from 'expo/config';
import { type ConfigPlugin, withAndroidManifest } from 'expo/config-plugins';

// No CI o versionCode é o número da execução: sempre cresce, então o Android aceita a atualização.
const versionCode = Number(process.env.ANDROID_VERSION_CODE ?? '1');

/** Só no teste do emulador: permite falar por http com a API falsa na própria máquina. */
const withLocalHttp: ConfigPlugin = (config) =>
  withAndroidManifest(config, (mod) => {
    const application = mod.modResults.manifest.application?.[0];
    if (application) application.$['android:usesCleartextTraffic'] = 'true';
    return mod;
  });

const config: ExpoConfig = {
  name: 'Brinca POA',
  slug: 'brinca-poa',
  scheme: 'brincapoa',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: '#FFF8E7',
  android: {
    package: 'br.com.brincapoa.app',
    versionCode,
    // As fotos vêm só da galeria: o seletor do sistema não precisa de permissão.
    blockedPermissions: ['android.permission.CAMERA'],
    adaptiveIcon: { foregroundImage: './assets/icon-foreground.png', backgroundColor: '#10A9A5' },
  },
  plugins: [
    'expo-router',
    'expo-font',
    // Deixa o token da sessão fora do backup automático do Android.
    'expo-secure-store',
    ['expo-location', { locationWhenInUsePermission: 'Usamos sua localização só para mostrar os lugares mais perto de você.' }],
    ['expo-speech-recognition', { microphonePermission: 'Usamos o microfone só enquanto você busca um lugar por voz.' }],
    ['expo-notifications', { icon: './assets/icon-notification.png', color: '#15803D' }],
    ['expo-splash-screen', { image: './assets/icon-foreground.png', backgroundColor: '#FFF8E7', imageWidth: 200 }],
  ],
};

export default process.env.E2E === '1' ? withLocalHttp(config) : config;
