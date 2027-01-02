import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { colors, radii } from '../theme/tokens';

/** Cartões vazios pulsando no lugar da lista, enquanto ela carrega. */
export function PlacesSkeleton() {
  const reduced = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (!reduced) pulse.value = withRepeat(withTiming(0.45, { duration: 700, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [pulse, reduced]);
  const motion = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View style={motion} accessible accessibilityRole="progressbar" accessibilityLabel="Carregando lugares">
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.card}>
          <View style={styles.cover} />
          <View style={styles.body}>
            <View style={[styles.line, { width: '62%', height: 16 }]} />
            <View style={[styles.line, { width: '40%' }]} />
            <View style={[styles.line, { width: '78%', height: 22 }]} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16, overflow: 'hidden', borderRadius: radii.card, borderWidth: 2.5, borderColor: colors.cardBorder, backgroundColor: colors.white },
  cover: { height: 132, backgroundColor: '#FFE4E6' },
  body: { padding: 14, gap: 10 },
  line: { height: 12, borderRadius: radii.full, backgroundColor: '#FFE4E6' },
});
