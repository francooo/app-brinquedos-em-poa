import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear } from '../src/components/Appear';
import { GradientButton, Press, type as text } from '../src/components/ui';
import { lastChecked, onboarded } from '../src/state/app';
import { colors, fonts, radii } from '../src/theme/tokens';

const SLIDES = [
  { emoji: '🎡', title: 'Bem-vindo ao Brinca POA!', body: 'Parques, pracinhas gratuitas e espaços infantis pagos de Porto Alegre, bairro a bairro, num só lugar.' },
  { emoji: '🗺️', title: 'Encontre o lugar certo', body: 'Filtre por bairro, idade e preço. No mapa, verde é gratuito e amarelo é pago.' },
  { emoji: '❤️', title: 'Guarde os preferidos', body: 'Toque no coração para salvar. Seus favoritos abrem até sem internet e, com uma conta, vão para qualquer aparelho.' },
] as const;

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index]!;
  const last = index === SLIDES.length - 1;

  const finish = () => {
    onboarded.set(() => true);
    // As novidades passam a contar a partir da primeira visita.
    lastChecked.set((current) => current ?? Date.now());
    router.dismissTo('/');
  };

  return (
    <LinearGradient colors={['#FFF8E7', '#FFF1F2', '#F0F9FF']} style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <Press onPress={finish} style={styles.skip}>
        <Text style={styles.skipText}>Pular</Text>
      </Press>
      <ScrollView contentContainerStyle={styles.content}>
        <View accessibilityLiveRegion="polite">
          <Appear key={index}>
            <Text style={styles.emoji} importantForAccessibility="no">{slide.emoji}</Text>
            <Text style={styles.title} accessibilityRole="header">
              {slide.title}
            </Text>
            <Text style={[text.body, styles.body]}>{slide.body}</Text>
          </Appear>
        </View>
        <View style={styles.dots} accessible accessibilityLabel={`Tela ${index + 1} de ${SLIDES.length}`}>
          {SLIDES.map((s, i) => (
            <View key={s.title} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
      </ScrollView>
      <View style={styles.actions}>
        {index > 0 && (
          <Press onPress={() => setIndex(index - 1)} style={styles.back}>
            <Text style={styles.skipText}>Voltar</Text>
          </Press>
        )}
        <GradientButton label={last ? 'Começar a brincar 🎉' : 'Próximo'} onPress={last ? finish : () => setIndex(index + 1)} style={{ flex: 1 }} />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 26 },
  skip: {
    alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: radii.full, borderWidth: 1.5,
    borderColor: colors.line, backgroundColor: colors.white,
  },
  skipText: { fontFamily: fonts.bodyBold, fontSize: 14, color: '#475569' },
  content: { flexGrow: 1, justifyContent: 'center', paddingVertical: 24 },
  emoji: { fontSize: 92, lineHeight: 116, textAlign: 'center' },
  title: { fontFamily: fonts.displayMedium, fontSize: 27, lineHeight: 34, color: colors.ink, textAlign: 'center', marginTop: 12 },
  body: { fontSize: 15, lineHeight: 24, textAlign: 'center', marginTop: 10 },
  dots: { flexDirection: 'row', gap: 7, justifyContent: 'center', marginTop: 24 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#FBCFE8' },
  dotOn: { width: 26, backgroundColor: colors.purple },
  actions: { flexDirection: 'row', gap: 10 },
  back: {
    minHeight: 52, justifyContent: 'center', paddingHorizontal: 22, borderRadius: radii.full, borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: colors.white,
  },
});
