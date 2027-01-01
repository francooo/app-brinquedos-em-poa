import { Redirect, Tabs } from 'expo-router';
import { TabBar } from '../../src/components/TabBar';
import { onboarded, useStore } from '../../src/state/app';
import { colors } from '../../src/theme/tokens';

export default function TabsLayout() {
  if (!useStore(onboarded)) return <Redirect href="/boas-vindas" />;
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.cream } }}>
      <Tabs.Screen name="index" options={{ title: 'Explorar' }} />
      <Tabs.Screen name="mapa" options={{ title: 'Mapa' }} />
      <Tabs.Screen name="favoritos" options={{ title: 'Favoritos' }} />
    </Tabs>
  );
}
