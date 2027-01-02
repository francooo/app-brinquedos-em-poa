import { type AgeFilter, type AreaFilter, type CategoryFilter, filterPlaces, isRainy, type PlaceWithDistance, type SortMode } from '@brinca/shared';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { openSigned } from '../../src/account';
import { Icon } from '../../src/components/Icon';
import { LuckyDice } from '../../src/components/LuckyDice';
import { NewPlacesSheet } from '../../src/components/NewPlacesSheet';
import { PlaceCard } from '../../src/components/PlaceCard';
import { PlacesSkeleton } from '../../src/components/Skeleton';
import { TAB_BAR_SPACE } from '../../src/components/TabBar';
import { useToast } from '../../src/components/Toast';
import { Chip, EmptyState, GradientButton, type GradientColors, Press, type as text } from '../../src/components/ui';
import { VoiceSearch } from '../../src/components/VoiceSearch';
import { useAccount } from '../../src/hooks/useAccount';
import { useLocation } from '../../src/hooks/useLocation';
import { useNotices } from '../../src/hooks/useNotices';
import { usePlaces } from '../../src/hooks/usePlaces';
import { useWeather } from '../../src/hooks/useWeather';
import { rainMode, useStore } from '../../src/state/app';
import { colors, fonts, gradients, radii } from '../../src/theme/tokens';

interface Option<T> {
  value: T;
  label: string;
  palette?: GradientColors;
}

const AREAS: Option<AreaFilter>[] = [
  { value: null, label: '📍 Todos os bairros' },
  { value: { neighborhood: 'Moinhos de Vento' }, label: 'Moinhos de Vento' },
  { value: { neighborhood: 'Centro Histórico' }, label: 'Centro Histórico' },
  { value: { neighborhood: 'Cidade Baixa' }, label: 'Cidade Baixa' },
  { value: { zone: 'sul' }, label: 'Zona Sul' },
  { value: { zone: 'norte' }, label: 'Zona Norte' },
  { value: { zone: 'leste' }, label: 'Zona Leste' },
];
const CATEGORIES: Option<CategoryFilter>[] = [
  { value: 'all', label: '✨ Todos' },
  { value: 'free', label: '💚 Gratuitos', palette: gradients.free },
  { value: 'paid', label: '⭐ Pagos', palette: gradients.paid },
  { value: 'outdoor', label: '🌳 Ar livre' },
  { value: 'accessible', label: '♿ Adaptados' },
  { value: 'parking', label: '🚗 Estacionamento' },
];
const AGES: Option<AgeFilter>[] = [
  { value: 'all', label: '👶 Todas as idades' },
  { value: '0-2', label: '🍼 0–2 anos' },
  { value: '3-5', label: '🧒 3–5 anos' },
  { value: '6-9', label: '🎒 6–9 anos' },
  { value: '10+', label: '🚀 10+ anos' },
];
const SORTS: Option<SortMode>[] = [
  { value: 'relevance', label: '✨ Relevância' },
  { value: 'rating', label: '⭐ Melhor avaliados' },
  { value: 'distance', label: '📍 Perto de mim' },
  { value: 'reviews', label: '💬 Mais comentados' },
];

export default function Explore() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { locate } = useLocation();
  const { places, isPending, isError, refetch } = usePlaces();
  const [query, setQuery] = useState('');
  const [area, setArea] = useState<AreaFilter>(null);
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [age, setAge] = useState<AgeFilter>('all');
  const [sort, setSort] = useState<SortMode>('relevance');
  const [refreshing, setRefreshing] = useState(false);
  const [checking, setChecking] = useState(false);
  const [listening, setListening] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const coveredOnly = useStore(rainMode);
  const { today } = useWeather();
  const unread = useNotices().unread.length;

  const { data: account } = useAccount();
  const home = account?.profile.homeNeighborhood ?? null;
  const areas = useMemo(() => withHome(home), [home]);

  const list = useMemo(() => filterPlaces(places, { query, area, category, age, sort, coveredOnly }), [places, query, area, category, age, sort, coveredOnly]);
  const freeCount = useMemo(() => places.filter((p) => p.type === 'free').length, [places]);
  const filtering = query !== '' || area !== null || category !== 'all' || age !== 'all' || coveredOnly;

  const clear = () => {
    setQuery('');
    setArea(null);
    setCategory('all');
    setAge('all');
    rainMode.set(false);
  };

  const chooseSort = async (next: SortMode) => {
    if (next === 'distance') {
      const outcome = await locate();
      if (outcome !== 'ok') {
        toast(outcome === 'denied' ? '📍 Sem a localização, não dá para ordenar por distância.' : '📍 Não encontramos sua localização agora.');
        return;
      }
    }
    setSort(next);
  };

  const refresh = async () => {
    setRefreshing(true);
    const { isError: failed } = await refetch();
    setNow(Date.now());
    setRefreshing(false);
    toast(failed ? '🧸 Sem conexão. Mostrando a última lista.' : '🎈 Lista atualizada!');
  };

  const renderItem = useCallback(({ item }: { item: PlaceWithDistance }) => <PlaceCard place={item} now={now} />, [now]);

  return (
    <>
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        renderItem={renderItem}
        initialNumToRender={4}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 14, paddingBottom: insets.bottom + TAB_BAR_SPACE }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[colors.purple, colors.pink]} progressViewOffset={insets.top} />}
        ListHeaderComponent={
          <View>
            <View style={styles.hello}>
              <Text style={[styles.greeting, { flex: 1 }]} accessibilityRole="header" numberOfLines={1}>
                Olá, {account?.name.split(' ')[0] ?? 'família'}! ☀️
              </Text>
              <Press
                onPress={() => router.push('/avisos')}
                accessibilityLabel={unread === 0 ? 'Avisos' : `Avisos, ${unread} ${unread === 1 ? 'não lido' : 'não lidos'}`}
                style={styles.avatar}
              >
                <Icon name="bell" size={22} color="#6D28D9" />
                {unread > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText} allowFontScaling={false}>
                      {unread}
                    </Text>
                  </View>
                )}
              </Press>
              <Press onPress={() => router.push('/perfil')} accessibilityLabel="Perfil da família" style={styles.avatar}>
                <Text style={{ fontSize: 24 }}>🦊</Text>
              </Press>
            </View>
            <Text style={text.body}>Bora brincar hoje? Parques e pracinhas de POA:</Text>
            <GradientButton
              label="Verificar lugares novos"
              compact
              colors={gradients.verify}
              icon={<Icon name="refresh" size={16} color={colors.white} />}
              onPress={() => setChecking(true)}
              style={{ alignSelf: 'flex-start', marginTop: 12 }}
            />

            {coveredOnly ? (
              <RainBanner label="☔ Modo chuva: só lugares cobertos" action="Desligar" onPress={() => rainMode.set(false)} />
            ) : (
              today && isRainy(today) && query === '' && <RainBanner label="🌧️ Hoje pode chover em POA" action="Ver cobertos" onPress={() => router.push('/chuva')} />
            )}

            <View style={styles.search}>
              <Icon name="search" size={18} color="#64748B" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Buscar parque ou bairro..."
                placeholderTextColor="#64748B"
                accessibilityLabel="Buscar parque ou bairro"
                returnKeyType="search"
                style={styles.input}
              />
              {query !== '' ? (
                <Press onPress={() => setQuery('')} accessibilityLabel="Limpar busca" hitSlop={12} style={{ padding: 6 }}>
                  <Icon name="close" size={16} color="#64748B" />
                </Press>
              ) : (
                <Press onPress={() => setListening(true)} accessibilityLabel="Buscar por voz" hitSlop={8} style={{ padding: 6 }}>
                  <Icon name="mic" size={20} color="#6D28D9" />
                </Press>
              )}
            </View>

            <ChipRow options={areas} selected={area} onSelect={setArea} palette={gradients.primary} />
            <ChipRow options={CATEGORIES} selected={category} onSelect={setCategory} />
            <ChipRow options={AGES} selected={age} onSelect={setAge} palette={gradients.age} />

            <View style={styles.count}>
              <Text style={text.section} accessibilityLiveRegion="polite">
                {list.length} {list.length === 1 ? 'lugar' : 'lugares'} para brincar
              </Text>
              {freeCount > 0 && <Text style={styles.free}>{freeCount} {freeCount === 1 ? 'gratuito' : 'gratuitos'} 💚</Text>}
            </View>
            <ChipRow options={SORTS} selected={sort} onSelect={(v) => void chooseSort(v)} palette={gradients.primary} />
            {query === '' && places.length > 0 && <LuckyDice pool={list} />}
            <View style={{ height: 14 }} />
          </View>
        }
        ListEmptyComponent={
          isPending ? (
            <PlacesSkeleton />
          ) : places.length > 0 && filtering ? (
            <EmptyState emoji="🧸" title="Nada por aqui... ainda!" text="Tente outro bairro ou limpe os filtros para ver todos os lugares.">
              <GradientButton label="Limpar filtros" compact onPress={clear} />
            </EmptyState>
          ) : isError ? (
            <EmptyState emoji="🧸" title="Não deu para conectar" text="Confira sua internet e tente de novo.">
              <GradientButton label="Tentar de novo" compact onPress={() => void refresh()} />
            </EmptyState>
          ) : (
            <EmptyState emoji="🎈" title="Estamos preparando a lista" text="Os primeiros lugares de Porto Alegre chegam em breve." />
          )
        }
      />
      <Press onPress={() => openSigned('/sugerir')} accessibilityLabel="Sugerir um lugar" style={[styles.fab, { bottom: insets.bottom + TAB_BAR_SPACE }]}>
        <Icon name="plus" size={26} color={colors.white} />
      </Press>
      {listening && (
        <VoiceSearch
          onText={setQuery}
          onClose={(problem) => {
            setListening(false);
            if (problem) toast(problem);
          }}
        />
      )}
      {checking && (
        <NewPlacesSheet
          onClose={() => {
            setChecking(false);
            setNow(Date.now());
          }}
        />
      )}
    </>
  );
}

function RainBanner({ label, action, onPress }: { label: string; action: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityLabel={`${label}. ${action}`} style={styles.rain}>
      <Text style={styles.rainText}>{label}</Text>
      <Text style={styles.rainAction}>{action}</Text>
    </Press>
  );
}

/** O bairro da família vem logo depois de "Todos os bairros". */
function withHome(home: string | null): Option<AreaFilter>[] {
  if (!home) return AREAS;
  const others = AREAS.filter(({ value }) => !(value && 'neighborhood' in value && value.neighborhood === home));
  return [others[0]!, { value: { neighborhood: home }, label: `🏡 ${home}` }, ...others.slice(1)];
}

interface ChipRowProps<T> {
  options: readonly Option<T>[];
  selected: T;
  onSelect: (value: T) => void;
  palette?: GradientColors;
}

function ChipRow<T>({ options, selected, onSelect, palette }: ChipRowProps<T>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={styles.chipsContent}>
      {options.map((o) => (
        <Chip key={o.label} label={o.label} selected={o.value === selected} onPress={() => onSelect(o.value)} palette={o.palette ?? palette} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hello: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radii.full, borderWidth: 2, borderColor: colors.line,
    backgroundColor: colors.white,
  },
  badge: {
    position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center',
    borderRadius: radii.full, borderWidth: 2, borderColor: colors.white, backgroundColor: '#E11D48',
  },
  badgeText: { fontFamily: fonts.bodyBold, fontSize: 10, lineHeight: 14, color: colors.white },
  fab: {
    position: 'absolute', right: 18, width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: radii.full,
    borderWidth: 3, borderColor: colors.white, backgroundColor: colors.pink, boxShadow: '0px 12px 24px -8px rgba(241, 91, 181, 0.65)',
  },
  greeting: { fontFamily: fonts.display, fontSize: 27, color: colors.ink },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, marginTop: 16, marginBottom: 6, paddingHorizontal: 14,
    backgroundColor: colors.white, borderRadius: radii.input, borderWidth: 1.5, borderColor: colors.line,
  },
  rain: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, marginTop: 14, paddingHorizontal: 14, borderRadius: radii.input,
    borderWidth: 1.5, borderColor: '#7DD3FC', backgroundColor: '#F0F9FF',
  },
  rainText: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
  rainAction: { fontFamily: fonts.bodyBold, fontSize: 13, color: '#0369A1' },
  input: { flex: 1, paddingVertical: 10, fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  chips: { marginHorizontal: -18, flexGrow: 0 },
  chipsContent: { gap: 8, paddingHorizontal: 18, paddingVertical: 4 },
  count: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 14, marginBottom: 4 },
  free: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: '#166534' },
});
