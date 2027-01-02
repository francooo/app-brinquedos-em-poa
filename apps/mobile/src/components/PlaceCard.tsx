import { formatAge, formatDistance, formatPrice, formatRating, isNewPlace, type PlaceWithDistance } from '@brinca/shared';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radii, shadows } from '../theme/tokens';
import { Cover } from './Cover';
import { FavoriteButton } from './FavoriteButton';
import { NewBadge, PriceBadge } from './PriceBadge';
import { Tag } from './ui';

export const openPlace = (id: string) => router.push({ pathname: '/lugar/[id]', params: { id } });

export const PlaceCard = memo(function PlaceCard({ place, now }: { place: PlaceWithDistance; now: number }) {
  return (
    <View style={[styles.card, shadows.card]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={describe(place, isNewPlace(place, now))}
        accessibilityHint="Abre os detalhes"
        onPress={() => openPlace(place.id)}
        style={({ pressed }) => pressed && { opacity: 0.92 }}
      >
        <Cover gradient={place.gradient} emoji={place.emoji} emojiSize={80} height={132} style={styles.cover}>
          <View style={styles.badges}>
            <PriceBadge place={place} />
            {isNewPlace(place, now) && <NewBadge />}
          </View>
        </Cover>
        <View style={styles.body}>
          <View style={styles.top}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={2}>
                {place.name}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                📍 {placeArea(place)}
              </Text>
            </View>
            <RatingPill rating={place.rating} />
          </View>
          <View style={styles.tags}>
            {cardTags(place).map(({ label, tone }) => (
              <Tag key={label} label={label} tone={tone} />
            ))}
          </View>
        </View>
      </Pressable>
      <FavoriteButton place={place} style={styles.favorite} />
    </View>
  );
});

/** O cartão inteiro é um botão: o leitor de tela recebe uma frase, sem os emojis. */
function describe(place: PlaceWithDistance, fresh: boolean): string {
  return [
    place.name, fresh && 'Novo', formatPrice(place), placeArea(place), place.rating !== null && `Nota ${formatRating(place.rating)}`,
    ...cardTags(place).map(({ label }) => label.slice(label.indexOf(' ') + 1)),
  ].filter(Boolean).join('. ');
}

export function placeArea(place: PlaceWithDistance): string {
  return place.distanceKm == null ? place.neighborhood : `${place.neighborhood} · ${formatDistance(place.distanceKm)}`;
}

export function RatingPill({ rating }: { rating: number | null }) {
  if (rating === null) return null;
  return (
    <View style={styles.rating} accessible accessibilityLabel={`Nota ${formatRating(rating)}`}>
      <Text style={styles.ratingText}>⭐ {formatRating(rating)}</Text>
    </View>
  );
}

function cardTags(p: PlaceWithDistance) {
  const age = formatAge(p);
  const f = p.features;
  const tags: { label: string; tone?: 'age' | 'good' }[] = [];
  if (age) tags.push({ label: `👶 ${age}`, tone: 'age' });
  if (f.covered) tags.push({ label: '☔ Coberto' });
  else if (p.outdoor) tags.push({ label: '🌳 Ar livre' });
  if (f.shade) tags.push({ label: '⛱️ Sombra' });
  if (f.bathroom) tags.push({ label: '🚻 Banheiro', tone: 'good' });
  if (f.fenced) tags.push({ label: '🛡️ Cercado' });
  if (f.accessible) tags.push({ label: '♿ Adaptado', tone: 'good' });
  if (f.parking) tags.push({ label: '🚗 Estacionamento' });
  return tags.slice(0, 4);
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radii.card, borderWidth: 2.5, borderColor: colors.cardBorder, marginBottom: 16 },
  cover: { borderTopLeftRadius: radii.card - 3, borderTopRightRadius: radii.card - 3 },
  badges: { position: 'absolute', left: 12, top: 12, gap: 6 },
  favorite: { position: 'absolute', right: 10, top: 10 },
  body: { padding: 14, gap: 10 },
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  name: { fontFamily: fonts.displayMedium, fontSize: 17, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 12.5, color: colors.muted, marginTop: 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rating: { backgroundColor: '#FEF3C7', borderRadius: radii.full, paddingHorizontal: 10, paddingVertical: 5 },
  ratingText: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: '#92400E' },
});
