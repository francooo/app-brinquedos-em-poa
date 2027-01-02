import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, type PressableProps, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { colors, fonts, gradients, radii, shadows } from '../theme/tokens';

export type GradientColors = readonly [string, string, ...string[]];

/** Gradientes vindos da API podem chegar incompletos. */
export function toGradient(list: readonly string[]): GradientColors {
  const [first, second, ...rest] = list;
  return first && second ? [first, second, ...rest] : gradients.primary;
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  colors?: GradientColors;
  icon?: ReactNode;
  disabled?: boolean;
  compact?: boolean;
  style?: ViewStyle;
}

export function GradientButton({ label, onPress, colors: palette = gradients.cta, icon, disabled = false, compact = false, style }: ButtonProps) {
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityLabel={label} style={[shadows.button, style]}>
      <LinearGradient colors={palette} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.button, compact && styles.compact, disabled && styles.disabled]}>
        {icon}
        <Text style={[styles.buttonText, compact && { fontSize: 13 }]} numberOfLines={1}>
          {label}
        </Text>
      </LinearGradient>
    </Press>
  );
}

/** Todo toque responde encolhendo, como pede o design system. */
export function Press({ style, children, ...props }: Omit<PressableProps, 'style' | 'children'> & { style?: ViewStyle | (ViewStyle | undefined)[]; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" {...props} style={({ pressed }) => [style, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  palette?: GradientColors;
}

export function Chip({ label, selected, onPress, palette = gradients.chip }: ChipProps) {
  const reduced = useReducedMotion();
  const turn = useSharedValue(0);
  const wiggle = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 6}deg` }, { scale: 1 + Math.abs(turn.value) * 0.06 }] }));
  const press = () => {
    if (!reduced) turn.value = withSequence(withTiming(-1, { duration: 120 }), withTiming(1, { duration: 200 }), withTiming(0, { duration: 140 }));
    onPress();
  };
  const text = <Text style={[styles.chipText, selected && { color: colors.white }]}>{label}</Text>;
  return (
    <Press onPress={press} accessibilityState={{ selected }} hitSlop={{ top: 4, bottom: 4 }}>
      <Animated.View style={wiggle}>
        {selected ? (
          <LinearGradient colors={palette} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.chip, { borderColor: 'transparent' }]}>
            {text}
          </LinearGradient>
        ) : (
          <View style={styles.chip}>{text}</View>
        )}
      </Animated.View>
    </Press>
  );
}

export function Tag({ label, tone = 'plain' }: { label: string; tone?: 'plain' | 'age' | 'good' }) {
  return (
    <View style={[styles.tag, tone === 'age' && { backgroundColor: '#E0F2FE' }, tone === 'good' && { backgroundColor: '#DCFCE7' }]}>
      <Text style={[styles.tagText, tone === 'age' && { color: '#075985' }, tone === 'good' && { color: '#166534' }]}>{label}</Text>
    </View>
  );
}

export function EmptyState({ emoji, title, text, children }: { emoji: string; title: string; text: string; children?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text style={{ fontSize: 54 }} importantForAccessibility="no">{emoji}</Text>
      <Text style={styles.emptyTitle} accessibilityRole="header">{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
      {children}
    </View>
  );
}

export const type: Record<'screenTitle' | 'body' | 'section', TextStyle> = {
  screenTitle: { fontFamily: fonts.display, fontSize: 24, color: colors.ink },
  section: { fontFamily: fonts.displayMedium, fontSize: 18, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.muted },
};

const styles = StyleSheet.create({
  pressed: { transform: [{ scale: 0.95 }] },
  button: {
    minHeight: 52, flexDirection: 'row', gap: 8, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center',
    borderRadius: radii.full, borderWidth: 2, borderColor: colors.white,
  },
  compact: { minHeight: 44, paddingHorizontal: 15 },
  disabled: { opacity: 0.6 },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.white, flexShrink: 1 },
  chip: {
    minHeight: 40, justifyContent: 'center', paddingHorizontal: 15, borderRadius: radii.full, borderWidth: 1.5,
    borderColor: colors.line, backgroundColor: colors.white,
  },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 13, color: '#475569' },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.full, backgroundColor: '#F1F5F9' },
  tagText: { fontFamily: fonts.bodyBold, fontSize: 11.5, color: '#475569' },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 36, paddingHorizontal: 16 },
  emptyTitle: { fontFamily: fonts.displayMedium, fontSize: 19, color: colors.ink, textAlign: 'center' },
  emptyText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.muted, textAlign: 'center', marginBottom: 10 },
});
