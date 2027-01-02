import type { Report, Review } from '@brinca/shared';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { openSigned } from '../account';
import { api, errorMessage } from '../api';
import { useStore } from '../state/app';
import { session } from '../state/session';
import { colors, fonts, gradients, radii } from '../theme/tokens';
import { useToast } from './Toast';
import { GradientButton, Press, type as text } from './ui';

export const useReviews = (placeId: string) => useQuery({ queryKey: ['reviews', placeId], queryFn: () => api.reviews(placeId) });

export function Reviews({ placeId }: { placeId: string }) {
  const { data, isPending, isError } = useReviews(placeId);
  const mine = data?.some((r) => r.mine) ?? false;
  return (
    <View style={{ marginTop: 24 }}>
      <Text style={text.section} accessibilityRole="header">
        Avaliações de famílias
      </Text>
      {isPending ? (
        <ActivityIndicator color={colors.purple} style={{ marginVertical: 16 }} accessibilityLabel="Carregando avaliações" />
      ) : isError && !data ? (
        <Text style={[text.body, styles.note]}>As avaliações não carregaram. Confira sua internet.</Text>
      ) : data?.length === 0 ? (
        <Text style={[text.body, styles.note]}>Ninguém avaliou ainda. Já foi? Conte como foi!</Text>
      ) : (
        data?.map((review) => <ReviewCard key={review.id} review={review} />)
      )}
      <GradientButton
        label={mine ? 'Editar minha avaliação' : '⭐ Avaliar este lugar'}
        compact
        colors={gradients.primary}
        onPress={() => openSigned(`/avaliar/${placeId}`)}
        style={{ alignSelf: 'flex-start', marginTop: 12 }}
      />
    </View>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const report = useReport();
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.author}>{review.mine ? `${review.author} (você)` : review.author}</Text>
        <Text style={styles.date}>{new Date(review.createdAt).toLocaleDateString('pt-BR')}</Text>
      </View>
      <Text style={{ fontSize: 13 }} accessibilityLabel={`${review.stars} de 5 estrelas`}>
        {'⭐'.repeat(review.stars)}
      </Text>
      {review.comment && <Text style={styles.comment}>{review.comment}</Text>}
      {!review.mine && (
        <Press onPress={() => report('review', review.id)} accessibilityLabel={`Denunciar avaliação de ${review.author}`} hitSlop={8} style={styles.report}>
          <Text style={styles.reportText}>Denunciar</Text>
        </Press>
      )}
    </View>
  );
}

/** Pergunta antes de enviar: uma denúncia não pode ser desfeita. */
export function useReport() {
  const toast = useToast();
  const signedIn = useStore(session) !== null;
  return (kind: Report['kind'], id: string) => {
    if (!signedIn) {
      toast('Entre na sua conta para denunciar.');
      return;
    }
    const send = () =>
      api
        .report({ kind, id })
        .then(() => toast('Denúncia enviada. Obrigado por cuidar da comunidade!'))
        .catch((error: unknown) => toast(errorMessage(error)));
    Alert.alert('Denunciar?', 'Use para conteúdo ofensivo, falso ou que exponha alguém. Com várias denúncias, ele sai do app.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Denunciar', style: 'destructive', onPress: () => void send() },
    ]);
  };
}

const styles = StyleSheet.create({
  note: { marginTop: 6 },
  card: { marginTop: 10, padding: 14, gap: 5, borderRadius: radii.input, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.white },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  author: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  date: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  comment: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: '#374151' },
  report: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  reportText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.muted },
});
