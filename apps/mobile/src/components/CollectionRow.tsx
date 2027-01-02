import { type Collection, inCollection, type PlaceWithDistance } from '@brinca/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { colors, fonts, gradients, radii } from '../theme/tokens';
import { type GradientColors, Press } from './ui';

// Tons mais escuros que os do kit: o texto branco precisa de contraste para ser lido.
export const COLLECTIONS: { value: Collection; emoji: string; name: string; palette: GradientColors }[] = [
  { value: 'all', emoji: '🎡', name: 'Todas', palette: ['#7C3AED', '#C026D3'] },
  { value: 'near', emoji: '📍', name: 'Perto de mim', palette: gradients.rain },
  { value: 'rain', emoji: '🌧️', name: 'Dia de chuva', palette: ['#4F46E5', '#7C3AED'] },
  { value: 'birthday', emoji: '🎂', name: 'Aniversário', palette: ['#BE185D', '#E11D48'] },
  { value: 'nature', emoji: '🌳', name: 'Natureza', palette: ['#15803D', '#3F7D0F'] },
];

interface Props {
  places: readonly PlaceWithDistance[];
  located: boolean;
  selected: Collection;
  onSelect: (collection: Collection) => void;
}

export function CollectionRow({ places, located, selected, onSelect }: Props) {
  const caption = (value: Collection) => {
    if (value === 'near' && !located) return 'até 3 km';
    const total = places.filter((p) => inCollection(p, value)).length;
    return `${total} ${total === 1 ? 'lugar' : 'lugares'}`;
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.content}>
      {COLLECTIONS.map(({ value, emoji, name, palette }) => (
        <Press key={value} onPress={() => onSelect(value)} accessibilityLabel={`Coleção ${name}, ${caption(value)}`} accessibilityState={{ selected: value === selected }}>
          <LinearGradient colors={palette} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, value === selected && styles.selected]}>
            <Text style={styles.emoji}>{emoji}</Text>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.caption}>{caption(value)}</Text>
          </LinearGradient>
        </Press>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { marginHorizontal: -18, marginTop: 14, flexGrow: 0 },
  content: { gap: 10, paddingHorizontal: 18, paddingVertical: 4 },
  card: { width: 128, padding: 12, borderRadius: radii.card, borderWidth: 3, borderColor: 'transparent' },
  selected: { borderColor: colors.sunyellow },
  emoji: { fontSize: 26, lineHeight: 34 },
  name: { fontFamily: fonts.displayMedium, fontSize: 14, color: colors.white },
  caption: { fontFamily: fonts.body, fontSize: 12, color: colors.white },
});
