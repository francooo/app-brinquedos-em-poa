import { formatDistance, formatTrip, type PlaceWithDistance } from '@brinca/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocation } from '../hooks/useLocation';
import { colors, fonts, radii } from '../theme/tokens';
import { useToast } from './Toast';
import { Press } from './ui';

/** Pede a localização só quando a família quer saber o tempo. */
export function TripTime({ place }: { place: PlaceWithDistance }) {
  const { location, locate } = useLocation();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (place.lat === null || place.lng === null) return null;

  const ask = async () => {
    setBusy(true);
    const outcome = await locate();
    setBusy(false);
    if (outcome !== 'ok') toast(outcome === 'denied' ? '📍 Sem a localização, não dá para calcular o tempo.' : '📍 Não encontramos sua localização agora.');
  };

  if (!location) {
    return (
      <Press onPress={() => void ask()} disabled={busy} style={styles.box}>
        <Text style={styles.action}>{busy ? 'Procurando você...' : '🧭 Ver tempo até aqui'}</Text>
      </Press>
    );
  }
  const trip = formatTrip(place.distanceKm);
  return (
    <View style={styles.box} accessible>
      <Text style={styles.time}>{trip ?? '🧭 Você está longe de Porto Alegre'}</Text>
      {trip && place.distanceKm != null && (
        <Text style={styles.note}>{formatDistance(place.distanceKm)} em linha reta. Estimativa sem trânsito: a rota exata abre em “Como chegar”.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 48, justifyContent: 'center', gap: 2, marginTop: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radii.input,
    borderWidth: 1.5, borderColor: '#DDD6FE', backgroundColor: '#F5F3FF',
  },
  action: { fontFamily: fonts.bodyBold, fontSize: 14, color: '#6D28D9' },
  time: { fontFamily: fonts.bodyBold, fontSize: 14.5, color: colors.ink },
  note: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.muted },
});
