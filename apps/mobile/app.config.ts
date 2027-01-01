import type { ExpoConfig } from 'expo/config';

// No CI o versionCode é o número da execução: sempre cresce, então o Android aceita a atualização.
const versionCode = Number(process.env.ANDROID_VERSION_CODE ?? '1');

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
    adaptiveIcon: { foregroundImage: './assets/icon-foreground.png', backgroundColor: '#10A9A5' },
  },
  plugins: [
    'expo-router',
    'expo-font',
    ['expo-splash-screen', { image: './assets/icon-foreground.png', backgroundColor: '#FFF8E7', imageWidth: 200 }],
  ],
};

export default config;
