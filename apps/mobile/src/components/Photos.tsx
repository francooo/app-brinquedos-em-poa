import type { Photo } from '@brinca/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Alert, Image, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, errorMessage } from '../api';
import { choosePhoto, type ReadyPhoto } from '../lib/photo';
import { session } from '../state/session';
import { colors, fonts, gradients, radii } from '../theme/tokens';
import { useReport } from './Reviews';
import { useToast } from './Toast';
import { GradientButton, Press, type as text } from './ui';

export function Photos({ placeId }: { placeId: string }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const report = useReport();
  const { data: photos = [] } = useQuery({ queryKey: ['photos', placeId], queryFn: () => api.photos(placeId) });
  const [draft, setDraft] = useState<ReadyPhoto | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const open = photos.find((p) => p.id === openId);

  const act = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  const reload = () => queryClient.invalidateQueries({ queryKey: ['photos', placeId] });

  const add = () => {
    if (!session.get()) {
      router.push('/entrar');
      return;
    }
    void act(async () => {
      const chosen = await choosePhoto().catch((error: unknown) => {
        console.warn('foto não verificada', error);
        return 'failed' as const;
      });
      if (chosen === 'failed') toast('📷 Não deu para verificar essa foto. Tente outra.');
      else if (chosen === 'face') {
        Alert.alert('Encontramos um rosto', 'Para proteger as crianças, só publicamos fotos sem rostos. Que tal uma só dos brinquedos?');
      } else if (chosen) setDraft(chosen);
    });
  };
  const publish = (photo: ReadyPhoto) =>
    act(async () => {
      await api.addPhoto(placeId, photo.base64);
      setDraft(null);
      toast('📷 Foto publicada! Obrigado!');
      await reload();
    });
  const remove = (photo: Photo) =>
    Alert.alert('Apagar sua foto?', 'Ela sai do app na hora.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: () =>
          void act(async () => {
            await api.deletePhoto(photo.id);
            setOpenId(null);
            toast('Foto apagada.');
            await reload();
          }),
      },
    ]);

  return (
    <View style={{ marginTop: 24 }}>
      <Text style={text.section} accessibilityRole="header">
        Fotos das famílias
      </Text>
      <Text style={[text.body, { marginTop: 6 }]}>Mostre os brinquedos e o espaço. Fotos com rostos são recusadas, para proteger as crianças.</Text>
      {photos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.rowContent}>
          {photos.map((photo, i) => (
            <Press key={photo.id} onPress={() => setOpenId(photo.id)} accessibilityLabel={`Abrir foto ${i + 1} de ${photos.length}${photo.mine ? ', sua' : ''}`}>
              <Image source={{ uri: api.photoUrl(photo.id) }} style={styles.thumb} />
            </Press>
          ))}
        </ScrollView>
      )}
      <GradientButton
        label={busy && !draft && !open ? 'Verificando a foto...' : '📷 Adicionar foto'}
        compact
        disabled={busy}
        colors={gradients.primary}
        onPress={add}
        style={{ alignSelf: 'flex-start', marginTop: 12 }}
      />
      {draft && (
        <Viewer uri={draft.uri} label="Sua foto, antes de publicar" onClose={() => !busy && setDraft(null)}>
          <Text style={styles.caution}>Confira: a verificação de rostos pode falhar. Publique só se ninguém puder ser reconhecido.</Text>
          <GradientButton label={busy ? 'Publicando...' : 'Publicar foto'} disabled={busy} onPress={() => void publish(draft)} />
        </Viewer>
      )}
      {open && (
        <Viewer uri={api.photoUrl(open.id)} label={`Foto enviada por ${open.mine ? 'você' : 'uma família'}`} onClose={() => setOpenId(null)}>
          {open.mine ? (
            <GradientButton label="Apagar minha foto" disabled={busy} onPress={() => remove(open)} />
          ) : (
            <GradientButton label="Denunciar foto" onPress={() => report('photo', open.id)} />
          )}
        </Viewer>
      )}
    </View>
  );
}

function Viewer({ uri, label, onClose, children }: { uri: string; label: string; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={[styles.viewer, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
        <Image source={{ uri }} resizeMode="contain" style={{ flex: 1 }} accessible accessibilityRole="image" accessibilityLabel={label} />
        {children}
        <Press onPress={onClose} style={styles.close}>
          <Text style={styles.closeText}>Fechar</Text>
        </Press>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: { marginHorizontal: -20, marginTop: 12 },
  rowContent: { gap: 10, paddingHorizontal: 20 },
  thumb: { width: 150, height: 112, borderRadius: radii.input, backgroundColor: colors.line },
  viewer: { flex: 1, gap: 12, paddingHorizontal: 16, backgroundColor: 'rgba(30,27,75,0.96)' },
  caution: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 20, color: colors.white, textAlign: 'center' },
  close: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.white },
});
