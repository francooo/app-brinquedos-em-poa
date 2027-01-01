import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../src/api';
import { colors, fonts, gradients, radii } from '../src/theme/tokens';

/** Tela provisória da Fase 0: prova que o APK abre e conversa com a API. */
export default function Home() {
  const insets = useSafeAreaInsets();
  const places = useQuery({ queryKey: ['places'], queryFn: api.places });
  const count = places.data?.length;

  let status = { emoji: '🔭', title: 'Procurando os lugares...', text: 'Só um instante.' };
  if (places.isError) {
    status = { emoji: '🧸', title: 'Não deu para conectar', text: 'Confira sua internet e tente de novo.' };
  } else if (count === 0) {
    status = { emoji: '🎈', title: 'Tudo conectado!', text: 'Os primeiros lugares de Porto Alegre chegam em breve.' };
  } else if (count !== undefined) {
    status = { emoji: '🎉', title: `${count} ${count === 1 ? 'lugar' : 'lugares'} para brincar`, text: 'Tudo conectado!' };
  }

  return (
    <ScrollView contentContainerStyle={[styles.screen, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}>
      <Text style={styles.brand} accessibilityRole="header">
        🎡 Brinca <Text style={{ color: colors.skyblue }}>POA</Text>
      </Text>
      <Text style={styles.greeting}>Olá, família! ☀️</Text>
      <Text style={styles.body}>Bora brincar hoje?</Text>

      <View style={styles.card} accessibilityLiveRegion="polite">
        <Text style={styles.emoji}>{status.emoji}</Text>
        <Text style={styles.title}>{status.title}</Text>
        <Text style={[styles.body, styles.center]}>{status.text}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={places.isFetching}
        onPress={() => void places.refetch()}
        style={({ pressed }) => [styles.buttonWrap, pressed && styles.pressed]}
      >
        <LinearGradient colors={gradients.verify} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.button}>
          <Text style={styles.buttonText}>{places.isFetching ? 'Verificando...' : 'Verificar lugares novos'}</Text>
        </LinearGradient>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, paddingHorizontal: 20, gap: 8 },
  brand: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, marginBottom: 20 },
  greeting: { fontFamily: fonts.display, fontSize: 27, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.muted },
  center: { textAlign: 'center' },
  card: {
    marginTop: 20,
    padding: 28,
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: radii.card,
    borderWidth: 2.5,
    borderColor: colors.cardBorder,
  },
  emoji: { fontSize: 56 },
  title: { fontFamily: fonts.displayMedium, fontSize: 20, color: colors.ink, textAlign: 'center' },
  buttonWrap: { marginTop: 20 },
  pressed: { transform: [{ scale: 0.95 }] },
  button: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: colors.white,
  },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.white },
});
