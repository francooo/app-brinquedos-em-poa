import type { Review } from '@brinca/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { api, errorMessage } from '../../src/api';
import { useCelebrate } from '../../src/components/Celebration';
import { Field, goBack, Input, LinkRow, Screen } from '../../src/components/Form';
import { useReviews } from '../../src/components/Reviews';
import { useToast } from '../../src/components/Toast';
import { EmptyState, GradientButton, Press, type as text } from '../../src/components/ui';
import { usePlaces } from '../../src/hooks/usePlaces';
import { colors, radii } from '../../src/theme/tokens';

const LABELS = ['', 'Não gostamos', 'Podia ser melhor', 'Legal', 'Muito bom', 'Amamos!'];
const MAX_COMMENT = 500;

export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { places } = usePlaces();
  const { data, isError, refetch } = useReviews(id);
  const name = places.find((p) => p.id === id)?.name;

  return (
    <Screen title="Avaliar lugar ⭐">
      {name && <Text style={[text.section, { marginTop: 4 }]}>{name}</Text>}
      {data ? (
        <ReviewForm placeId={id} mine={data.find((r) => r.mine)} />
      ) : isError ? (
        <EmptyState emoji="🧸" title="Não deu para abrir" text="Confira sua internet e tente de novo.">
          <GradientButton label="Tentar de novo" compact onPress={() => void refetch()} />
        </EmptyState>
      ) : (
        <ActivityIndicator size="large" color={colors.purple} style={{ marginTop: 48 }} accessibilityLabel="Carregando" />
      )}
    </Screen>
  );
}

function ReviewForm({ placeId, mine }: { placeId: string; mine: Review | undefined }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const celebrate = useCelebrate();
  const [stars, setStars] = useState(mine?.stars ?? 0);
  const [comment, setComment] = useState(mine?.comment ?? '');
  const [busy, setBusy] = useState(false);

  const act = async (work: () => Promise<void>, message: string, party = false) => {
    setBusy(true);
    try {
      await work();
      void queryClient.invalidateQueries({ queryKey: ['reviews', placeId] });
      void queryClient.invalidateQueries({ queryKey: ['places'] });
      toast(message);
      if (party) celebrate();
      goBack();
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Press key={n} onPress={() => setStars(n)} accessibilityLabel={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`} accessibilityState={{ selected: n === stars }} style={styles.star}>
            <Text style={[styles.starText, n > stars && { color: '#E5D9BE' }]}>★</Text>
          </Press>
        ))}
      </View>
      <Text style={[text.body, { textAlign: 'center' }]}>{stars ? LABELS[stars] : 'Toque nas estrelas'}</Text>
      <Field label="Conte como foi (opcional)" hint="Aparece com seu primeiro nome. Evite nomes e dados de crianças.">
        <Input
          value={comment}
          onChangeText={setComment}
          multiline
          maxLength={MAX_COMMENT}
          placeholder="Brinquedos, sombra, limpeza, segurança..."
          accessibilityLabel="Comentário"
        />
      </Field>
      <GradientButton
        label={busy ? 'Enviando...' : 'Publicar avaliação'}
        disabled={busy || stars === 0}
        onPress={() => void act(() => api.saveReview(placeId, { stars, comment: comment.trim() || null }), '⭐ Avaliação publicada! Obrigado!', true)}
        style={{ marginTop: 24 }}
      />
      {mine && !busy && <LinkRow label="Apagar minha avaliação" danger onPress={() => void act(() => api.deleteReview(placeId), 'Avaliação apagada.')} />}
    </>
  );
}

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 4, marginTop: 18 },
  star: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: radii.full },
  starText: { fontSize: 42, lineHeight: 50, color: colors.sunyellow },
});
