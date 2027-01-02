import type { Place } from '@brinca/shared';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { favorites, toggleFavorite, useStore } from '../state/app';
import { colors, radii } from '../theme/tokens';
import { Icon } from './Icon';
import { useToast } from './Toast';
import { Press } from './ui';

export function FavoriteButton({ place, style }: { place: Pick<Place, 'id' | 'name'>; style?: ViewStyle }) {
  const saved = useStore(favorites).includes(place.id);
  const toast = useToast();
  const [bursts, setBursts] = useState(0);

  const toggle = () => {
    const added = toggleFavorite(place.id);
    if (added) setBursts((n) => n + 1);
    toast(added ? `❤️ ${place.name} salvo nos favoritos!` : `💔 ${place.name} saiu dos favoritos`);
  };

  return (
    <Press
      accessibilityLabel={saved ? `Remover ${place.name} dos favoritos` : `Favoritar ${place.name}`}
      accessibilityState={{ selected: saved }}
      hitSlop={6}
      onPress={toggle}
      style={[styles.button, style]}
    >
      <Icon name="heart" color={colors.coral} filled={saved} />
      {bursts > 0 && <HeartBurst key={bursts} />}
    </Press>
  );
}

const HEARTS = ['💖', '❤️', '💗', '💖', '❤️', '💗'];

function HeartBurst() {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!reduced) progress.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) });
  }, [progress, reduced]);
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.burst]} importantForAccessibility="no-hide-descendants">
      {HEARTS.map((heart, i) => (
        <Heart key={i} heart={heart} index={i} progress={progress} />
      ))}
    </View>
  );
}

function Heart({ heart, index, progress }: { heart: string; index: number; progress: SharedValue<number> }) {
  const angle = (index / HEARTS.length) * Math.PI * 2;
  const motion = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ translateX: Math.cos(angle) * 38 * progress.value }, { translateY: Math.sin(angle) * 38 * progress.value - 8 * progress.value }, { scale: 0.6 + 0.6 * progress.value }],
  }));
  return <Animated.Text allowFontScaling={false} style={[styles.heart, motion]}>{heart}</Animated.Text>;
}

const styles = StyleSheet.create({
  button: { width: 42, height: 42, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.94)' },
  burst: { alignItems: 'center', justifyContent: 'center' },
  heart: { position: 'absolute', fontSize: 15 },
});
