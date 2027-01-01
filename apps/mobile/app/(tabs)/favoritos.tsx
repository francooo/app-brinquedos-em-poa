import type { PlaceWithDistance } from '@brinca/shared';
import { router } from 'expo-router';
import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FavoriteButton } from '../../src/components/FavoriteButton';
import { PlaceRow } from '../../src/components/PlaceRow';
import { TAB_BAR_SPACE } from '../../src/components/TabBar';
import { EmptyState, GradientButton, type as text } from '../../src/components/ui';
import { usePlaces } from '../../src/hooks/usePlaces';
import { favorites, useStore } from '../../src/state/app';

export default function Favorites() {
  const insets = useSafeAreaInsets();
  const { places } = usePlaces();
  const byId = new Map(places.map((p) => [p.id, p]));
  const saved = useStore(favorites)
    .map((id) => byId.get(id))
    .filter((p): p is PlaceWithDistance => p !== undefined);

  return (
    <FlatList
      data={saved}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => (
        <PlaceRow place={item}>
          <FavoriteButton place={item} />
        </PlaceRow>
      )}
      contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 14, paddingBottom: insets.bottom + TAB_BAR_SPACE }}
      ListHeaderComponent={
        <View style={{ marginBottom: 16 }}>
          <Text style={text.screenTitle} accessibilityRole="header">
            Favoritos ❤️
          </Text>
          <Text style={text.body}>
            {saved.length
              ? `${saved.length} ${saved.length === 1 ? 'lugar salvo' : 'lugares salvos'} para o próximo passeio`
              : 'Seus lugares guardados aparecem aqui'}
          </Text>
        </View>
      }
      ListEmptyComponent={
        <EmptyState emoji="🧸" title="Nenhum favorito ainda" text="Toque no coração de um parque para guardar aqui para a próxima saída.">
          <GradientButton label="Explorar parques" compact onPress={() => router.navigate('/')} />
        </EmptyState>
      }
    />
  );
}
