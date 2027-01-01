import { formatPrice, type Place } from '@brinca/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, gradients, radii } from '../theme/tokens';

export function PriceBadge({ place }: { place: Pick<Place, 'type' | 'priceLabel'> }) {
  const free = place.type === 'free';
  return (
    <LinearGradient colors={free ? gradients.free : gradients.paid} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.badge}>
      <Text style={styles.text} numberOfLines={1}>
        {free ? '💚' : '⭐'} {formatPrice(place)}
      </Text>
    </LinearGradient>
  );
}

export function NewBadge() {
  return (
    <View style={[styles.badge, { backgroundColor: colors.coral }]}>
      <Text style={styles.text}>NOVO!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start', maxWidth: 230, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.full, borderWidth: 2,
    borderColor: colors.white, transform: [{ rotate: '-3deg' }],
  },
  // Sombra no texto garante leitura do branco sobre verde e amarelo claros.
  text: {
    fontFamily: fonts.bodyBold, fontSize: 11.5, color: colors.white, textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2,
  },
});
