import { filterPlaces, formatAge, formatPrice, formatRating, formatTrip, isInPortoAlegre, mapPosition } from '@brinca/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CityMap } from '../../src/components/CityMap';
import { Cover } from '../../src/components/Cover';
import { openPlace } from '../../src/components/PlaceCard';
import { TAB_BAR_SPACE } from '../../src/components/TabBar';
import { GradientButton, type as text } from '../../src/components/ui';
import { useLocation } from '../../src/hooks/useLocation';
import { usePlaces } from '../../src/hooks/usePlaces';
import { rainMode, useStore } from '../../src/state/app';
import { colors, fonts, gradients, radii, shadows } from '../../src/theme/tokens';

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { places } = usePlaces();
  const { location } = useLocation();
  const coveredOnly = useStore(rainMode);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const window = useWindowDimensions();
  // O mapa termina acima da barra inferior, para o cartão do lugar nunca ficar escondido.
  const mapHeight = Math.max(360, Math.min(640, window.height - insets.top - insets.bottom - TAB_BAR_SPACE - 186));
  const pinned = filterPlaces(places, { coveredOnly }).filter((p) => p.mapX !== null && p.mapY !== null);
  const selected = pinned.find((p) => p.id === selectedId);

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 14, paddingBottom: insets.bottom + TAB_BAR_SPACE }}>
      <View style={styles.head}>
        <Text style={text.screenTitle} accessibilityRole="header">
          Mapa de POA 🗺️
        </Text>
        <View style={styles.legend}>
          <Legend color={colors.parkgreen} label="Gratuito" />
          <Legend color={colors.sunyellow} label="Pago" />
        </View>
      </View>
      <Text style={[text.body, { marginBottom: 12 }]}>
        {pinned.length} {pinned.length === 1 ? 'lugar marcado' : 'lugares marcados'}{coveredOnly ? ', só cobertos' : ''}. Toque num pin para ver. As posições são aproximadas.
      </Text>

      <GradientButton
        label={coveredOnly ? '☀️ Desligar modo chuva' : '🌦️ Modo dia de chuva'}
        compact
        colors={gradients.rain}
        onPress={() => (coveredOnly ? rainMode.set(false) : router.push('/chuva'))}
        style={{ alignSelf: 'flex-start', marginBottom: 12 }}
      />

      <View>
        <CityMap
          places={pinned}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
          height={mapHeight}
          raining={coveredOnly}
          from={location && isInPortoAlegre(location) ? mapPosition(location) : null}
        />
        {selected && (
          <View style={[styles.mini, shadows.float]} accessibilityLiveRegion="polite">
            <Cover gradient={selected.gradient} emoji={selected.emoji} emojiSize={28} height={58} centered style={styles.cover} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>
                {selected.name}
              </Text>
              <Text style={styles.meta} numberOfLines={2}>
                {[formatPrice(selected), formatAge(selected), selected.rating !== null && `⭐ ${formatRating(selected.rating)}`, formatTrip(selected.distanceKm)]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            <GradientButton label="Ver detalhes" compact colors={gradients.primary} onPress={() => openPlace(selected.id)} />
          </View>
        )}
      </View>
      <Text style={styles.credit} accessibilityRole="link" onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright')}>
        Dados de parques e praças: © colaboradores do OpenStreetMap
      </Text>
    </ScrollView>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  legend: { flexDirection: 'row', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { fontFamily: fonts.bodyBold, fontSize: 11.5, color: '#475569' },
  dot: { width: 11, height: 11, borderRadius: 6 },
  mini: {
    position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11,
    borderRadius: 22, backgroundColor: colors.white,
  },
  credit: { marginTop: 10, paddingVertical: 8, textAlign: 'center', fontFamily: fonts.body, fontSize: 11.5, color: colors.muted },
  cover: { width: 54, borderRadius: radii.input },
  name: { fontFamily: fonts.displayMedium, fontSize: 14.5, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 16, color: colors.muted },
});
