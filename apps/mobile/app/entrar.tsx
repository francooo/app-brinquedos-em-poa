import { useQueryClient } from '@tanstack/react-query';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Text } from 'react-native';
import { signIn } from '../src/account';
import { API_URL, errorMessage } from '../src/api';
import { goBack, Screen } from '../src/components/Form';
import { useToast } from '../src/components/Toast';
import { GradientButton, Press, type as text } from '../src/components/ui';
import { googleErrorMessage, loginAvailable } from '../src/lib/google';
import { session } from '../src/state/session';
import { colors, fonts } from '../src/theme/tokens';

const BENEFITS = ['❤️ Seus favoritos em qualquer aparelho', '⭐ Avaliar os lugares que você visitou', '🎈 Sugerir pracinhas que faltam no app'];

export default function SignIn() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const enter = async () => {
    setBusy(true);
    try {
      if (!(await signIn(queryClient))) return;
      toast(`👋 Que bom ver você, ${session.get()?.name.split(' ')[0]}!`);
      // Só caminhos do próprio app, mesmo que a tela tenha sido aberta por um link.
      if (next && /^\/(?!\/)/.test(next)) router.replace(next as Href);
      else goBack();
    } catch (error) {
      console.warn('login falhou', error);
      toast(googleErrorMessage(error) ?? errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Entrar">
      <Text style={styles.emoji} importantForAccessibility="no">🦊</Text>
      <Text style={styles.title} accessibilityRole="header">Sua conta no Brinca POA</Text>
      {BENEFITS.map((benefit) => (
        <Text key={benefit} style={styles.benefit}>
          {benefit}
        </Text>
      ))}
      <GradientButton
        label={loginAvailable ? (busy ? 'Entrando...' : 'Entrar com o Google') : 'Login disponível em breve'}
        disabled={busy || !loginAvailable}
        onPress={() => void enter()}
        style={{ marginTop: 26 }}
      />
      <Text style={[text.body, styles.small]}>
        Guardamos só o seu nome e o identificador da conta. Seu e-mail não fica com a gente. Explorar e usar o mapa não exigem conta.
      </Text>
      <Press accessibilityRole="link" onPress={() => void Linking.openURL(`${API_URL}/privacidade`)} style={styles.privacy}>
        <Text style={styles.privacyText}>Como cuidamos dos seus dados</Text>
      </Press>
    </Screen>
  );
}

const styles = StyleSheet.create({
  emoji: { fontSize: 76, lineHeight: 98, textAlign: 'center', marginTop: 12 },
  title: { fontFamily: fonts.displayMedium, fontSize: 22, color: colors.ink, textAlign: 'center', marginBottom: 18 },
  benefit: { fontFamily: fonts.body, fontSize: 15, lineHeight: 30, color: colors.ink },
  small: { fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 18 },
  privacy: { minHeight: 44, justifyContent: 'center', alignSelf: 'center' },
  privacyText: { fontFamily: fonts.bodyBold, fontSize: 13, color: '#6D28D9' },
});
