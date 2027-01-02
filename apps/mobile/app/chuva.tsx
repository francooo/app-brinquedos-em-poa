import { describeWeather, filterPlaces, isRainy, type WeatherDay } from '@brinca/shared';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useCelebrate } from '../src/components/Celebration';
import { Screen } from '../src/components/Form';
import { PlaceRow } from '../src/components/PlaceRow';
import { useToast } from '../src/components/Toast';
import { EmptyState, GradientButton, type as text } from '../src/components/ui';
import { usePlaces } from '../src/hooks/usePlaces';
import { useWeather } from '../src/hooks/useWeather';
import { formatDay } from '../src/lib/dates';
import { rainMode, useStore } from '../src/state/app';
import { colors, fonts, gradients, radii } from '../src/theme/tokens';

const DAYS = 5;

export default function RainScreen() {
  const on = useStore(rainMode);
  const toast = useToast();
  const celebrate = useCelebrate();
  const { places, isPending } = usePlaces();
  const covered = filterPlaces(places, { coveredOnly: true });

  const toggle = () => {
    rainMode.set(!on);
    toast(on ? '☀️ Modo chuva desligado. Bora para o parque!' : '🌦️ Modo chuva ligado: só lugares cobertos!');
    if (!on) celebrate();
  };

  return (
    <Screen title="Modo dia de chuva 🌦️">
      <Forecast />
      <Text style={[text.body, { marginTop: 14 }]}>
        Chuva chegando? Sem drama: com o modo chuva, a lista e o mapa mostram só os lugares cobertos.
      </Text>
      <GradientButton label={on ? '☀️ Desligar modo chuva' : '🌦️ Ligar modo chuva'} colors={gradients.rain} onPress={toggle} style={{ marginTop: 14 }} />

      <Text style={[text.section, { marginTop: 26, marginBottom: 10 }]} accessibilityRole="header">
        {covered.length > 0 ? `Lugares cobertos (${covered.length})` : 'Lugares cobertos'}
      </Text>
      {covered.map((place) => (
        <PlaceRow key={place.id} place={place} />
      ))}
      {covered.length === 0 && !isPending && (
        <EmptyState emoji="☔" title="Nenhum lugar coberto ainda" text="Conhece um? Sugira pelo botão + da tela Explorar e marque “Coberto”." />
      )}
      {covered.length > 0 && <Text style={styles.note}>Só entram aqui os lugares que sabemos que são cobertos. Pode haver outros.</Text>}
    </Screen>
  );
}

function Forecast() {
  const { days, isPending, refetch } = useWeather();
  if (isPending) return <ActivityIndicator color={colors.purple} style={{ marginVertical: 36 }} accessibilityLabel="Carregando a previsão" />;
  if (days.length === 0) {
    return (
      <EmptyState emoji="🌥️" title="Sem previsão agora" text="Não deu para consultar o tempo. Os lugares cobertos continuam abaixo.">
        <GradientButton label="Tentar de novo" compact onPress={() => void refetch()} />
      </EmptyState>
    );
  }
  return (
    <>
      <Text style={[text.section, { marginTop: 4, marginBottom: 10 }]} accessibilityRole="header">
        Previsão em Porto Alegre
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
        {days.slice(0, DAYS).map((day) => (
          <Day key={day.date} day={day} />
        ))}
      </ScrollView>
      <Text style={styles.credit} accessibilityRole="link" onPress={() => void Linking.openURL('https://open-meteo.com/')}>
        Previsão: Open-Meteo.com
      </Text>
    </>
  );
}

function Day({ day }: { day: WeatherDay }) {
  const { emoji, label } = describeWeather(day.code);
  const { short, long } = formatDay(day.date);
  const rain = day.rainChance === null ? '' : `, ${day.rainChance}% de chance de chuva`;
  return (
    <View style={[styles.day, isRainy(day) && styles.rainy]} accessible accessibilityLabel={`${long}: ${label}, de ${day.min} a ${day.max} graus${rain}`}>
      <Text style={styles.weekday}>{short}</Text>
      <Text style={{ fontSize: 28, lineHeight: 36 }}>{emoji}</Text>
      <Text style={styles.temperature}>{day.max}°</Text>
      <Text style={styles.small}>{day.min}°</Text>
      <Text style={styles.small}>{day.rainChance === null ? '–' : `💧 ${day.rainChance}%`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  day: { minWidth: 72, alignItems: 'center', gap: 2, paddingVertical: 11, paddingHorizontal: 8, borderRadius: radii.input, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white },
  rainy: { borderColor: '#7DD3FC', backgroundColor: '#F0F9FF' },
  weekday: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.ink },
  temperature: { fontFamily: fonts.displayMedium, fontSize: 17, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 12, color: '#475569' },
  credit: { paddingVertical: 10, fontFamily: fonts.body, fontSize: 11.5, color: colors.muted },
  note: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.muted },
});
