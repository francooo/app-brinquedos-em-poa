import type { Place } from '@brinca/shared';
import { StyleSheet, type ViewStyle } from 'react-native';
import { favorites, toggleFavorite, useStore } from '../state/app';
import { colors, radii } from '../theme/tokens';
import { HEARTS, useBurst } from './Burst';
import { Icon } from './Icon';
import { useToast } from './Toast';
import { Press } from './ui';

export function FavoriteButton({ place, style }: { place: Pick<Place, 'id' | 'name'>; style?: ViewStyle }) {
  const saved = useStore(favorites).includes(place.id);
  const toast = useToast();
  const [burst, fire] = useBurst(HEARTS);

  const toggle = () => {
    const added = toggleFavorite(place.id);
    if (added) fire();
    toast(added ? `❤️ ${place.name} salvo nos favoritos!` : `💔 ${place.name} saiu dos favoritos`);
  };

  return (
    <Press
      accessibilityLabel={saved ? `Remover ${place.name} dos favoritos` : `Favoritar ${place.name}`}
      accessibilityState={{ selected: saved }}
      hitSlop={6}
      onPress={toggle}
      style={[styles.button, style]}
    >
      <Icon name="heart" color={colors.coral} filled={saved} />
      {burst}
    </Press>
  );
}

const styles = StyleSheet.create({
  button: { width: 42, height: 42, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.94)' },
});
