import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

export const HEARTS = ['💖', '✨', '❤️', '💗', '✨', '💖', '❤️', '💗'];
export const SPARKLES = ['✨', '⭐', '💫', '✨', '🌟', '💫', '✨', '⭐'];

/** Devolve o desenho, para pôr dentro do botão, e a função que solta os brilhos. */
export function useBurst(glyphs: readonly string[] = SPARKLES): [ReactNode, () => void] {
  const [round, setRound] = useState(0);
  return [round > 0 && <Burst key={round} glyphs={glyphs} />, () => setRound((n) => n + 1)];
}

function Burst({ glyphs }: { glyphs: readonly string[] }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!reduced) progress.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) });
  }, [progress, reduced]);
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.burst]} importantForAccessibility="no-hide-descendants">
      {glyphs.map((glyph, i) => (
        <Spark key={i} glyph={glyph} angle={(i / glyphs.length) * Math.PI * 2} progress={progress} />
      ))}
    </View>
  );
}

function Spark({ glyph, angle, progress }: { glyph: string; angle: number; progress: SharedValue<number> }) {
  const motion = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ translateX: Math.cos(angle) * 40 * progress.value }, { translateY: Math.sin(angle) * 40 * progress.value - 8 * progress.value }, { scale: 0.6 + 0.6 * progress.value }],
  }));
  return <Animated.Text allowFontScaling={false} style={[styles.glyph, motion]}>{glyph}</Animated.Text>;
}

const styles = StyleSheet.create({
  burst: { alignItems: 'center', justifyContent: 'center' },
  glyph: { position: 'absolute', fontSize: 15 },
});
