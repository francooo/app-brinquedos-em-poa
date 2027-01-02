import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, gradients, radii } from '../theme/tokens';
import { Icon } from './Icon';
import { Chip, type GradientColors, Press, type as text } from './ui';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Tela secundária: voltar, título e conteúdo que sobe com o teclado. */
export function Screen({ title, children }: { title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View style={[styles.head, { paddingTop: insets.top + 10 }]}>
        <Press onPress={goBack} accessibilityLabel="Voltar" style={styles.back}>
          <Icon name="back" color={colors.ink} />
        </Press>
        <Text style={[text.screenTitle, { flex: 1, fontSize: 21 }]} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 32 }}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: 20, gap: 8 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

export function Input({ style, ...props }: TextInputProps) {
  return <TextInput placeholderTextColor="#64748B" {...props} style={[styles.input, props.multiline && styles.multiline, style]} />;
}

interface PicksProps<T extends string> {
  options: readonly { value: T; label: string }[];
  selected: readonly T[];
  onToggle: (value: T) => void;
  palette?: GradientColors;
}

export function Picks<T extends string>({ options, selected, onToggle, palette = gradients.chip }: PicksProps<T>) {
  return (
    <View style={styles.picks}>
      {options.map(({ value, label }) => (
        <Chip key={value} label={label} selected={selected.includes(value)} onPress={() => onToggle(value)} palette={palette} />
      ))}
    </View>
  );
}

export function LinkRow({ label, onPress, danger = false }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Press onPress={onPress} style={styles.link}>
      <Text style={[styles.linkText, danger && { color: '#BE123C' }]}>{label}</Text>
    </Press>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10 },
  back: { width: 44, height: 44, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  label: { fontFamily: fonts.bodyBold, fontSize: 13.5, color: colors.ink },
  hint: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.muted },
  input: {
    minHeight: 50, paddingHorizontal: 15, paddingVertical: 12, borderRadius: radii.input, borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: colors.white, fontFamily: fonts.body, fontSize: 15, color: colors.ink,
  },
  multiline: { minHeight: 104, textAlignVertical: 'top' },
  picks: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  link: {
    minHeight: 52, justifyContent: 'center', paddingHorizontal: 16, marginTop: 10, borderRadius: radii.input, borderWidth: 1.5,
    borderColor: colors.line, backgroundColor: colors.white,
  },
  linkText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
});
