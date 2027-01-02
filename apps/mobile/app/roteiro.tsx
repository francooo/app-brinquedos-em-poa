import {
  buildWeekendPlan, describeWeather, isRainy, nextForSlot, PLAN_SLOTS, type PlanSlot, type PlaceWithDistance, type WeatherDay, weekendOf, type WeekendPlan,
} from '@brinca/shared';
import { type ReactNode, useMemo, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, View } from 'react-native';
import { useCelebrate } from '../src/components/Celebration';
import { LinkRow, Screen } from '../src/components/Form';
import { PlaceRow } from '../src/components/PlaceRow';
import { ReminderRow } from '../src/components/ReminderRow';
import { useToast } from '../src/components/Toast';
import { EmptyState, GradientButton, Press, type as text } from '../src/components/ui';
import { useAccount } from '../src/hooks/useAccount';
import { usePlaces } from '../src/hooks/usePlaces';
import { useWeather } from '../src/hooks/useWeather';
import { formatDay } from '../src/lib/dates';
import { scheduleReminder } from '../src/reminder';
import { favorites, savedPlan, useStore } from '../src/state/app';
import { colors, fonts, radii } from '../src/theme/tokens';

const SLOTS: Record<PlanSlot, { time: string; note: string }> = {
  saturdayMorning: { time: '9h30', note: 'Começar o dia brincando' },
  saturdayRain: { time: '15h', note: 'Plano B coberto, se chover' },
  sundayMorning: { time: '10h', note: 'Mais um dia de parque' },
  sundayAfternoon: { time: '16h', note: 'Fechar o fim de semana' },
};
type Choices = Partial<Record<PlanSlot, string>>;

export default function PlanScreen() {
  const { places, isPending, refetch } = usePlaces();
  return (
    <Screen title="Roteiro do fim de semana 🗓️">
      {places.length > 0 ? (
        <Plan places={places} />
      ) : isPending ? (
        <ActivityIndicator size="large" color={colors.purple} style={{ marginTop: 48 }} accessibilityLabel="Carregando lugares" />
      ) : (
        <EmptyState emoji="🧸" title="Não deu para montar agora" text="Confira sua internet e tente de novo.">
          <GradientButton label="Tentar de novo" compact onPress={() => void refetch()} />
        </EmptyState>
      )}
    </Screen>
  );
}

function Plan({ places }: { places: PlaceWithDistance[] }) {
  const toast = useToast();
  const celebrate = useCelebrate();
  const { data: account } = useAccount();
  const { days } = useWeather();
  const favoriteIds = useStore(favorites);
  const saved = useStore(savedPlan);
  const [weekend] = useState(() => weekendOf(new Date()));
  const isSaved = saved?.saturday === weekend.saturday;
  const [changes, setChanges] = useState<Choices>({});

  const home = account?.profile.homeNeighborhood;
  const preferences = useMemo(
    () => ({ favoriteIds: new Set(favoriteIds), homeNeighborhood: home, seed: weekend.saturday }),
    [favoriteIds, home, weekend.saturday],
  );
  const plan = useMemo(() => {
    const choices: Choices = { ...(isSaved && saved.places), ...changes };
    const byId = new Map(places.map((p) => [p.id, p]));
    const chosen = PLAN_SLOTS.map((slot) => byId.get(choices[slot] ?? ''));
    // O que já foi escolhido fica; só os horários vazios recebem sugestão.
    const rest = buildWeekendPlan(places.filter((p) => !chosen.includes(p)), preferences);
    return Object.fromEntries(PLAN_SLOTS.map((slot, i) => [slot, chosen[i] ?? rest[slot]])) as WeekendPlan;
  }, [changes, isSaved, places, preferences, saved]);

  const ids = (of: WeekendPlan): Choices => Object.fromEntries(PLAN_SLOTS.flatMap((slot) => (of[slot] ? [[slot, of[slot].id]] : [])));
  const swap = (slot: PlanSlot) => {
    const next = nextForSlot(places, plan, slot, preferences);
    if (!next || next.id === plan[slot]?.id) toast('🧸 Não temos outra opção para este horário.');
    else setChanges(ids({ ...plan, [slot]: next }));
  };
  const save = () => {
    savedPlan.set(() => ({ saturday: weekend.saturday, places: ids(plan) }));
    setChanges({});
    scheduleReminder().catch((error: unknown) => console.warn('lembrete não agendado', error));
    toast('🗓️ Roteiro salvo! Bom fim de semana!');
    celebrate();
  };
  const share = () => {
    const line = (slot: PlanSlot) => plan[slot] && `${SLOTS[slot].time} ${plan[slot].name}${slot === 'saturdayRain' ? ' (se chover)' : ''}`;
    const day = (date: string, slots: PlanSlot[]) => [formatDay(date).long, ...slots.map(line).filter(Boolean)].join('\n');
    const message = ['🎡 Nosso roteiro no Brinca POA', day(weekend.saturday, ['saturdayMorning', 'saturdayRain']), day(weekend.sunday, ['sundayMorning', 'sundayAfternoon'])].join('\n\n');
    Share.share({ message }).catch(() => toast('Não deu para compartilhar agora.'));
  };

  const stop = (slot: PlanSlot) => <Stop slot={slot} place={plan[slot]} onSwap={() => swap(slot)} />;
  const pending = Object.keys(changes).length > 0;

  return (
    <>
      <Text style={text.body}>
        {favoriteIds.length > 0 ? 'Montamos um roteiro começando pelos seus favoritos.' : 'Montamos um roteiro para você. Com favoritos salvos, ele começa por eles.'} Não gostou de algum? É só
        trocar.
      </Text>
      <DayCard date={weekend.saturday} forecast={days.find((d) => d.date === weekend.saturday)}>
        {stop('saturdayMorning')}
        {stop('saturdayRain')}
      </DayCard>
      <DayCard date={weekend.sunday} forecast={days.find((d) => d.date === weekend.sunday)}>
        {stop('sundayMorning')}
        {stop('sundayAfternoon')}
      </DayCard>
      <Text style={styles.note}>Os horários são sugestões. Confira se o lugar estará aberto.</Text>
      {isSaved && !pending ? (
        <>
          <Text style={styles.saved}>✅ Roteiro salvo neste aparelho</Text>
          <ReminderRow />
        </>
      ) : (
        <GradientButton label="Salvar roteiro 🎉" onPress={save} style={{ marginTop: 16 }} />
      )}
      <LinkRow label="💬 Compartilhar roteiro" onPress={share} />
    </>
  );
}

function DayCard({ date, forecast, children }: { date: string; forecast: WeatherDay | undefined; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.dayHead}>
        <Text style={[text.section, { flex: 1 }]} accessibilityRole="header">
          {formatDay(date).long}
        </Text>
        {forecast && (
          <Text style={[styles.forecast, isRainy(forecast) && { color: '#0369A1' }]}>
            {describeWeather(forecast.code).emoji} {forecast.max}°{forecast.rainChance !== null && ` · 💧 ${forecast.rainChance}%`}
          </Text>
        )}
      </View>
      {children}
    </View>
  );
}

function Stop({ slot, place, onSwap }: { slot: PlanSlot; place: PlaceWithDistance | null; onSwap: () => void }) {
  const { time, note } = SLOTS[slot];
  return (
    <View style={{ marginTop: 12 }}>
      <View style={styles.stopHead}>
        <Text style={styles.time}>{time}</Text>
        <Text style={[styles.slotNote, { flex: 1 }]}>{note}</Text>
        {place && (
          <Press onPress={onSwap} accessibilityLabel={`Trocar o lugar das ${time}`} hitSlop={6} style={styles.swap}>
            <Text style={styles.swapText}>Trocar</Text>
          </Press>
        )}
      </View>
      {place ? <PlaceRow place={place} style={{ marginBottom: 0 }} /> : <Text style={text.body}>Ainda não temos um lugar para este horário.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 18, padding: 14, borderRadius: radii.card, borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#FFFDF6' },
  dayHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  forecast: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: '#475569' },
  stopHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  time: { fontFamily: fonts.displayMedium, fontSize: 15, color: '#6D28D9' },
  slotNote: { fontFamily: fonts.body, fontSize: 12.5, color: colors.muted },
  swap: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: radii.full, backgroundColor: '#F3E8FF' },
  swapText: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: '#6D28D9' },
  note: { marginTop: 12, fontFamily: fonts.body, fontSize: 12.5, color: colors.muted },
  saved: { marginTop: 18, marginBottom: 4, fontFamily: fonts.bodyBold, fontSize: 14, color: '#166534', textAlign: 'center' },
});
