import { useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Text } from 'react-native';
import { deleteAccount, signOut } from '../src/account';
import { API_URL, errorMessage } from '../src/api';
import { LinkRow, Screen } from '../src/components/Form';
import { ReminderRow } from '../src/components/ReminderRow';
import { useToast } from '../src/components/Toast';
import { type as text } from '../src/components/ui';
import { useStore } from '../src/state/app';
import { session } from '../src/state/session';

export default function Settings() {
  const account = useStore(session);
  const queryClient = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const act = async (work: () => Promise<void>, message: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
      toast(message);
      router.dismissTo('/');
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  const confirmDelete = () =>
    Alert.alert('Excluir sua conta?', 'Seu perfil, suas avaliações, suas fotos e os favoritos salvos na conta são apagados na hora. Não dá para desfazer.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir conta', style: 'destructive', onPress: () => void act(() => deleteAccount(queryClient), 'Conta excluída. Seus dados foram apagados.') },
    ]);

  return (
    <Screen title="Configurações ⚙️">
      <Text style={text.body}>{account ? `Você entrou como ${account.name}.` : 'Você está usando o app sem conta.'}</Text>
      {!account && <LinkRow label="Entrar com o Google" onPress={() => router.push('/entrar')} />}
      <ReminderRow />
      <LinkRow label="❓ Ajuda" onPress={() => router.push('/ajuda')} />
      <LinkRow label="🎡 Rever boas-vindas" onPress={() => router.push('/boas-vindas')} />
      <LinkRow label="🔒 Privacidade" onPress={() => void Linking.openURL(`${API_URL}/privacidade`)} />
      <LinkRow label="🗺️ Crédito do mapa: OpenStreetMap" onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright')} />
      {account && (
        <>
          <LinkRow label="Sair da conta" onPress={() => void act(() => signOut(queryClient), 'Você saiu da conta. Até logo!')} />
          <LinkRow label="Excluir minha conta" danger onPress={confirmDelete} />
        </>
      )}
      <Text style={[text.body, { textAlign: 'center', marginTop: 24, fontSize: 12.5 }]}>
        Brinca POA {Constants.expoConfig?.version} ({Constants.expoConfig?.android?.versionCode})
      </Text>
    </Screen>
  );
}
