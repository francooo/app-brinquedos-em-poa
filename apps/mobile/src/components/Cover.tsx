import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode, useEffect, useId } from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { toGradient } from './ui';

interface Props {
  gradient: readonly string[];
  emoji: string;
  emojiSize: number;
  height: number;
  floating?: boolean;
  centered?: boolean;
  style?: ViewStyle;
  children?: ReactNode;
}

export function Cover({ gradient, emoji, emojiSize, height, floating = false, centered = false, style, children }: Props) {
  return (
    <LinearGradient colors={toGradient(gradient)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.cover, { height }, centered && styles.centered, style]}>
      <Dots />
      <FloatingEmoji emoji={emoji} size={emojiSize} moving={floating} centered={centered} />
      {children}
    </LinearGradient>
  );
}

/** Bolinhas brancas: a textura de festa da marca, presente em toda capa. */
function Dots() {
  const id = useId();
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <Pattern id={`${id}a`} width={16} height={16} patternUnits="userSpaceOnUse">
          <Circle cx={8} cy={8} r={1.6} fill="#fff" fillOpacity={0.5} />
        </Pattern>
        <Pattern id={`${id}b`} width={26} height={26} patternUnits="userSpaceOnUse">
          <Circle cx={20} cy={23} r={1.4} fill="#fff" fillOpacity={0.3} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id}a)`} />
      <Rect width="100%" height="100%" fill={`url(#${id}b)`} />
    </Svg>
  );
}

function FloatingEmoji({ emoji, size, moving, centered }: { emoji: string; size: number; moving: boolean; centered: boolean }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const animate = moving && !reduced;

  useEffect(() => {
    if (animate) progress.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [animate, progress]);

  const motion = useAnimatedStyle(() => ({
    transform: [{ translateY: -9 * progress.value }, { rotate: `${-2 + 4 * progress.value}deg` }],
  }));

  return (
    <Animated.Text
      accessibilityElementsHidden
      importantForAccessibility="no"
      allowFontScaling={false}
      style={[{ fontSize: size, lineHeight: size * 1.25 }, !centered && styles.corner, motion]}
    >
      {emoji}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  cover: { overflow: 'hidden' },
  centered: { alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', right: 14, bottom: 2 },
});
