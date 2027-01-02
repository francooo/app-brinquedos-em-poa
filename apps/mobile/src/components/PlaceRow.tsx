import { formatAge, formatPrice, type PlaceWithDistance } from '@brinca/shared';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors, fonts, radii, shadows } from '../theme/tokens';
import { Cover } from './Cover';
import { openPlace, placeArea } from './PlaceCard';
import { Press } from './ui';

interface Props {
  place: PlaceWithDistance;
  children?: ReactNode;
  onOpen?: () => void;
  style?: ViewStyle;
}

export function PlaceRow({ place, children, onOpen, style }: Props) {
  const details = [`${place.type === 'free' ? '💚' : '⭐'} ${formatPrice(place)}`, formatAge(place)].filter(Boolean).join(' · ');
  return (
    <View style={[styles.row, shadows.card, style]}>
      <Press
        onPress={() => {
          onOpen?.();
          openPlace(place.id);
        }}
        accessibilityLabel={`${place.name}. ${details}. ${place.neighborhood}`}
        style={styles.link}
      >
        <Cover gradient={place.gradient} emoji={place.emoji} emojiSize={28} height={58} centered style={styles.cover} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {place.name}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {details}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            📍 {placeArea(place)}
          </Text>
        </View>
      </Press>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, marginBottom: 12, backgroundColor: colors.white,
    borderRadius: 22, borderWidth: 2, borderColor: colors.cardBorder,
  },
  link: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  cover: { width: 58, borderRadius: radii.input },
  name: { fontFamily: fonts.displayMedium, fontSize: 15, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted },
});
