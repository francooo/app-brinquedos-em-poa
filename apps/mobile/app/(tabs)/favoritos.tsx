import { type Collection, inCollection, type PlaceWithDistance } from '@brinca/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLLECTIONS, CollectionRow } from '../../src/components/CollectionRow';
import { FavoriteButton } from '../../src/components/FavoriteButton';
import { PlaceRow } from '../../src/components/PlaceRow';
import { TAB_BAR_SPACE } from '../../src/components/TabBar';
import { useToast } from '../../src/components/Toast';
import { EmptyState, GradientButton, type as text } from '../../src/components/ui';
import { useLocation } from '../../src/hooks/useLocation';
import { usePlaces } from '../../src/hooks/usePlaces';
import { favorites, useStore } from '../../src/state/app';
import { gradients } from '../../src/theme/tokens';

export default function Favorites() {
  const insets = useSafeAreaInsets();
  const { places } = usePlaces();
  const byId = new Map(places.map((p) => [p.id, p]));
  const saved = useStore(favorites)
    .map((id) => byId.get(id))
    .filter((p): p is PlaceWithDistance => p !== undefined);
  const toast = useToast();
  const { location, locate } = useLocation();
  const [collection, setCollection] = useState<Collection>('all');
  const list = saved.filter((p) => inCollection(p, collection));
  const name = COLLECTIONS.find((c) => c.value === collection)!.name;

  const choose = async (next: Collection) => {
    if (next === 'near' && !location) {
      const outcome = await locate();
      if (outcome !== 'ok') {
        toast(outcome === 'denied' ? '📍 Sem a localização, não dá para saber o que está perto.' : '📍 Não encontramos sua localização agora.');
        return;
      }
    }
    setCollection(next);
  };

  return (
    <FlatList
      data={list}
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
          <GradientButton label="🗓️ Roteiro do fim de semana" compact colors={gradients.paid} onPress={() => router.push('/roteiro')} style={{ alignSelf: 'flex-start', marginTop: 12 }} />
          {saved.length > 0 && <CollectionRow places={saved} located={location !== null} selected={collection} onSelect={(c) => void choose(c)} />}
        </View>
      }
      ListEmptyComponent={
        saved.length > 0 ? (
          <EmptyState emoji="🧺" title="Nada nesta coleção ainda" text={`Favorite lugares que combinam com “${name}” para montar sua lista.`} />
        ) : (
          <EmptyState emoji="🧸" title="Nenhum favorito ainda" text="Toque no coração de um parque para guardar aqui para a próxima saída.">
            <GradientButton label="Explorar parques" compact onPress={() => router.navigate('/')} />
          </EmptyState>
        )
      }
    />
  );
}
