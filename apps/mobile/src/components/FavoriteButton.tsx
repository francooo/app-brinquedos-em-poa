import type { Place } from '@brinca/shared';
import { StyleSheet, type ViewStyle } from 'react-native';
import { favorites, toggleFavorite, useStore } from '../state/app';
import { colors, radii } from '../theme/tokens';
import { Icon } from './Icon';
import { useToast } from './Toast';
import { Press } from './ui';

export function FavoriteButton({ place, style }: { place: Pick<Place, 'id' | 'name'>; style?: ViewStyle }) {
  const saved = useStore(favorites).includes(place.id);
  const toast = useToast();
  return (
    <Press
      accessibilityLabel={saved ? `Remover ${place.name} dos favoritos` : `Favoritar ${place.name}`}
      accessibilityState={{ selected: saved }}
      hitSlop={6}
      onPress={() => toast(toggleFavorite(place.id) ? `❤️ ${place.name} salvo nos favoritos!` : `💔 ${place.name} saiu dos favoritos`)}
      style={[styles.button, style]}
    >
      <Icon name="heart" color={colors.coral} filled={saved} />
    </Press>
  );
}

const styles = StyleSheet.create({
  button: { width: 42, height: 42, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.94)' },
});
