import { LinearGradient } from 'expo-linear-gradient';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { favorites, useStore } from '../state/app';
import { colors, fonts, gradients, radii, shadows } from '../theme/tokens';
import { Icon, type IconName } from './Icon';

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Explorar', icon: 'compass' },
  mapa: { label: 'Mapa', icon: 'map' },
  favoritos: { label: 'Favoritos', icon: 'heart' },
};
/** Espaço que as telas reservam para a barra flutuante não cobrir o conteúdo. */
export const TAB_BAR_SPACE = 96;

export function TabBar({ state, emitter, navigateToTab }: Props) {
  const insets = useSafeAreaInsets();
  const count = useStore(favorites).length;
  return (
    <View style={[styles.bar, shadows.float, { bottom: insets.bottom + 14 }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const active = state.index === index;
        const color = active ? colors.white : '#64748B';
        const badge = route.name === 'favoritos' && count > 0;
        const onPress = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!active && !event.defaultPrevented) navigateToTab(route.key);
        };
        const content = (
          <>
            <Icon name={tab.icon} color={color} />
            <Text style={[styles.label, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {tab.label}
            </Text>
            {badge && (
              <View style={styles.badge}>
                <Text style={styles.badgeText} allowFontScaling={false}>
                  {count > 99 ? '99+' : count}
                </Text>
              </View>
            )}
          </>
        );
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={badge ? `${tab.label}, ${count} salvos` : tab.label}
            onPress={onPress}
            style={{ flex: 1 }}
          >
            {active ? (
              <LinearGradient colors={gradients.tab} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tab}>
                {content}
              </LinearGradient>
            ) : (
              <View style={styles.tab}>{content}</View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: 18, right: 18, flexDirection: 'row', padding: 7, borderRadius: radii.full,
    backgroundColor: 'rgba(255,255,255,0.96)', borderWidth: 1, borderColor: 'rgba(226,232,240,0.8)',
  },
  tab: { minHeight: 46, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: radii.full },
  label: { fontFamily: fonts.bodyBold, fontSize: 12.5 },
  badge: {
    position: 'absolute', top: 2, right: 8, minWidth: 19, height: 19, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center',
    borderRadius: radii.full, borderWidth: 2, borderColor: colors.white, backgroundColor: '#E11D48',
  },
  badgeText: { fontFamily: fonts.bodyBold, fontSize: 9.5, lineHeight: 13, color: colors.white },
});
