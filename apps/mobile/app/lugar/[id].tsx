import { type FeatureKey, formatAge, formatPrice, formatRating, isNewPlace, matchesAge } from '@brinca/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Share, StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedRef, useAnimatedStyle, useScrollOffset } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBurst } from '../../src/components/Burst';
import { Cover } from '../../src/components/Cover';
import { FavoriteButton } from '../../src/components/FavoriteButton';
import { Icon } from '../../src/components/Icon';
import { Photos } from '../../src/components/Photos';
import { placeArea } from '../../src/components/PlaceCard';
import { NewBadge, PriceBadge } from '../../src/components/PriceBadge';
import { Reviews, useReport } from '../../src/components/Reviews';
import { useToast } from '../../src/components/Toast';
import { TripTime } from '../../src/components/TripTime';
import { EmptyState, GradientButton, Press, Tag, type as text } from '../../src/components/ui';
import { useAccount } from '../../src/hooks/useAccount';
import { usePlaces } from '../../src/hooks/usePlaces';
import { directionsUrl, shareMessage } from '../../src/lib/links';
import { colors, fonts, radii } from '../../src/theme/tokens';

const FEATURES: [FeatureKey, string, string][] = [
  ['bathroom', '🚻', 'Banheiro ou fraldário'],
  ['fenced', '🛡️', 'Área cercada'],
  ['shade', '⛱️', 'Tem sombra'],
  ['accessible', '♿', 'Brinquedos adaptados'],
  ['parking', '🚗', 'Estacionamento'],
  ['covered', '☔', 'Coberto (dia de chuva)'],
];

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function PlaceDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { places, isPending } = usePlaces();
  const report = useReport();
  const [sparkles, sparkle] = useBurst();
  const { data: account } = useAccount();
  const [now] = useState(() => Date.now());
  const place = places.find((p) => p.id === id);
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(scroller);
  // Ao passar da capa, um fundo separa os botões do texto que rola por baixo.
  const headerStyle = useAnimatedStyle(() => ({ opacity: interpolate(offset.value, [140, 190], [0, 1], Extrapolation.CLAMP) }));

  if (!place) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        {isPending ? (
          <ActivityIndicator size="large" color={colors.purple} accessibilityLabel="Carregando" />
        ) : (
          <EmptyState emoji="🧸" title="Lugar não encontrado" text="Ele pode ter saído da lista.">
            <GradientButton label="Ver outros lugares" compact onPress={() => router.replace('/')} />
          </EmptyState>
        )}
      </View>
    );
  }

  const age = formatAge(place);
  const suitsKids = account?.profile.ageRanges.some((range) => matchesAge(place, range)) ?? false;
  const info = [
    ['📍 Endereço', place.address],
    ['🏙️ Bairro', placeArea(place)],
    ['🕐 Horário', place.hours ?? 'Não informado'],
    ['🎟️ Valores', formatPrice(place)],
  ] as const;

  const open = () => Linking.openURL(directionsUrl(place)).catch(() => toast('🧭 Não deu para abrir o mapa neste aparelho.'));
  const share = () => {
    sparkle();
    return Share.share({ message: shareMessage(place) }).catch(() => toast('Não deu para compartilhar agora.'));
  };

  return (
    <View style={{ flex: 1 }}>
      <Animated.ScrollView ref={scroller} contentContainerStyle={{ paddingBottom: 24 }}>
        <Cover gradient={place.gradient} emoji={place.emoji} emojiSize={124} height={230 + insets.top} floating />
        <View style={styles.body}>
          <View style={styles.badges}>
            <PriceBadge place={place} />
            {isNewPlace(place, now) && <NewBadge />}
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {place.name}
          </Text>
          <Text style={text.body}>
            {place.rating === null
              ? 'Ainda sem avaliações'
              : `⭐ ${formatRating(place.rating)} · ${place.reviewCount} ${place.reviewCount === 1 ? 'avaliação' : 'avaliações'} de famílias`}
          </Text>
          <View style={styles.tags}>
            {age && <Tag label={`👶 ${age}`} tone="age" />}
            {suitsKids && <Tag label="🏡 Combina com suas crianças" tone="good" />}
            {place.outdoor !== null && <Tag label={place.outdoor ? '🌳 Ar livre' : '🏠 Ambiente interno'} />}
          </View>
          <Text style={styles.description}>{place.description}</Text>

          <View style={styles.grid}>
            {info.map(([label, value]) => (
              <View key={label} style={styles.info} accessible>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value}</Text>
              </View>
            ))}
          </View>

          <TripTime place={place} />

          <Text style={[text.section, { marginTop: 22, marginBottom: 8 }]} accessibilityRole="header">
            Estrutura do lugar
          </Text>
          {FEATURES.map(([key, emoji, label]) => (
            <Feature key={key} emoji={emoji} label={label} value={place.features[key]} />
          ))}
          <Text style={[text.body, { marginTop: 14, fontSize: 12.5 }]}>
            Horários e valores podem mudar. Vale confirmar com o lugar antes de sair.
          </Text>
          {place.community && (
            <Press onPress={() => report('place', place.id)} style={styles.report}>
              <Text style={styles.reportText}>Lugar sugerido por uma família. Algo errado? Denunciar</Text>
            </Press>
          )}
          <Photos placeId={place.id} />
          <Reviews placeId={place.id} />
        </View>
      </Animated.ScrollView>
      <Animated.View pointerEvents="none" style={[styles.header, { height: insets.top + 64 }, headerStyle]} />

      <Press onPress={goBack} accessibilityLabel="Voltar" style={[styles.round, { top: insets.top + 10, left: 16 }]}>
        <Icon name="back" color={colors.ink} />
      </Press>
      <FavoriteButton place={place} style={{ ...styles.round, top: insets.top + 10, right: 16 }} />

      <View style={[styles.actions, { paddingBottom: insets.bottom + 12 }]}>
        <GradientButton label="Como chegar" onPress={() => void open()} icon={<Icon name="navigate" size={18} color={colors.white} />} style={{ flex: 1 }} />
        <Press onPress={() => void share()} accessibilityLabel={`Compartilhar ${place.name}`} style={styles.share}>
          <Icon name="share" size={18} color="#6D28D9" />
          <Text style={styles.shareText}>Compartilhar</Text>
          {sparkles}
        </Press>
      </View>
    </View>
  );
}

function Feature({ emoji, label, value }: { emoji: string; label: string; value: boolean | null }) {
  const answer = value === null ? 'Não informado' : value ? 'Sim' : 'Não';
  return (
    <View style={styles.feature} accessible accessibilityLabel={`${label}: ${answer}`}>
      <Text style={{ fontSize: 18 }}>{emoji}</Text>
      <Text style={styles.featureLabel}>{label}</Text>
      {value ? <Icon name="check" color="#15803D" size={20} /> : <Text style={styles.featureAnswer}>{answer}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingTop: 18 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  title: { fontFamily: fonts.display, fontSize: 25, lineHeight: 31, color: colors.ink },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  description: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: '#374151', marginTop: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  info: {
    flexGrow: 1, flexBasis: '45%', padding: 13, gap: 3, borderRadius: radii.input, borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: colors.white,
  },
  infoLabel: { fontFamily: fonts.bodyBold, fontSize: 11.5, color: colors.muted },
  infoValue: { fontFamily: fonts.bodyBold, fontSize: 13.5, lineHeight: 19, color: colors.ink },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, borderBottomWidth: 1, borderBottomColor: '#F5E9CC' },
  featureLabel: { flex: 1, fontFamily: fonts.body, fontSize: 14.5, color: colors.ink },
  featureAnswer: { fontFamily: fonts.body, fontSize: 12.5, color: colors.muted },
  report: { minHeight: 44, justifyContent: 'center' },
  reportText: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: '#6D28D9' },
  header: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.cream, borderBottomWidth: 1, borderBottomColor: colors.line },
  round: {
    position: 'absolute', width: 44, height: 44, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  actions: {
    flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, backgroundColor: colors.cream, borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  share: {
    minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 16, borderRadius: radii.full, borderWidth: 2,
    borderColor: colors.purple, backgroundColor: colors.white,
  },
  shareText: { fontFamily: fonts.bodyBold, fontSize: 13.5, color: '#6D28D9' },
});
