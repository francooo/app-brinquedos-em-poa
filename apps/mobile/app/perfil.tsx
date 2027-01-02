import { type Account, type AgeRange, normalize, type Profile } from '@brinca/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { openSigned } from '../src/account';
import { api, errorMessage } from '../src/api';
import { Field, goBack, Input, LinkRow, Picks, Screen } from '../src/components/Form';
import { useToast } from '../src/components/Toast';
import { EmptyState, GradientButton, type as text } from '../src/components/ui';
import { useAccount } from '../src/hooks/useAccount';
import { useStore } from '../src/state/app';
import { session } from '../src/state/session';
import { colors, fonts, gradients } from '../src/theme/tokens';

const AGES: { value: AgeRange; label: string }[] = [
  { value: '0-2', label: '🍼 0–2 anos' },
  { value: '3-5', label: '🧒 3–5 anos' },
  { value: '6-9', label: '🎒 6–9 anos' },
  { value: '10+', label: '🚀 10+ anos' },
];
const SUGGESTED = 6;

export default function ProfileScreen() {
  const signedIn = useStore(session) !== null;
  const { data, isError, refetch } = useAccount();

  return (
    <Screen title="Perfil da família 🏡">
      {!signedIn ? (
        <EmptyState emoji="🦊" title="Entre para criar seu perfil" text="Salve as idades das crianças e seu bairro, e leve seus favoritos para outro aparelho.">
          <GradientButton label="Entrar" compact onPress={() => router.push('/entrar')} />
        </EmptyState>
      ) : data ? (
        <ProfileForm account={data} />
      ) : isError ? (
        <EmptyState emoji="🧸" title="Seu perfil não carregou" text="Confira sua internet e tente de novo.">
          <GradientButton label="Tentar de novo" compact onPress={() => void refetch()} />
        </EmptyState>
      ) : (
        <ActivityIndicator size="large" color={colors.purple} style={{ marginVertical: 48 }} accessibilityLabel="Carregando perfil" />
      )}
      <View style={{ marginTop: 20 }}>
        <LinkRow label="🎈 Sugerir um lugar" onPress={() => openSigned('/sugerir')} />
        <LinkRow label="⚙️ Configurações" onPress={() => router.push('/configuracoes')} />
      </View>
    </Screen>
  );
}

function ProfileForm({ account }: { account: Account }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [ages, setAges] = useState<AgeRange[]>(account.profile.ageRanges);
  const [neighborhood, setNeighborhood] = useState(account.profile.homeNeighborhood);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: places } = useQuery({ queryKey: ['places'], queryFn: api.places });
  const neighborhoods = useMemo(
    () => [...new Set((places ?? []).map((p) => p.neighborhood).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [places],
  );
  const matches = search.trim() ? neighborhoods.filter((n) => normalize(n).includes(normalize(search))).slice(0, SUGGESTED) : [];
  const shown = neighborhood && !matches.includes(neighborhood) ? [neighborhood, ...matches] : matches;

  const save = async () => {
    setBusy(true);
    try {
      const profile: Profile = await api.saveProfile({ ageRanges: ages, homeNeighborhood: neighborhood });
      queryClient.setQueryData<Account>(['account'], { ...account, profile });
      toast('🏡 Perfil salvo! Boa brincadeira!');
      goBack();
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <View style={styles.who}>
        <Text style={{ fontSize: 46 }} importantForAccessibility="no">🦊</Text>
        <Text style={styles.name}>{account.name}</Text>
      </View>
      <Field label="Idade das crianças" hint="Usamos para avisar quando um lugar combina com elas. Não pedimos nome nem data de nascimento.">
        <Picks options={AGES} selected={ages} onToggle={(v) => setAges((c) => (c.includes(v) ? c.filter((a) => a !== v) : [...c, v]))} palette={gradients.age} />
      </Field>
      <Field label="Seu bairro" hint={neighborhood ? 'Toque no bairro marcado para remover.' : 'Ele vira o primeiro filtro da tela Explorar.'}>
        <Input value={search} onChangeText={setSearch} placeholder="Digite para procurar" accessibilityLabel="Procurar bairro" />
        {shown.length > 0 && (
          <Picks
            options={shown.map((value) => ({ value, label: value }))}
            selected={neighborhood ? [neighborhood] : []}
            onToggle={(v) => setNeighborhood((c) => (c === v ? null : v))}
            palette={gradients.primary}
          />
        )}
        {search.trim() !== '' && matches.length === 0 && <Text style={text.body}>Nenhum bairro com esse nome tem lugares no app.</Text>}
      </Field>
      <GradientButton label={busy ? 'Salvando...' : 'Salvar perfil 🎉'} disabled={busy} onPress={() => void save()} style={{ marginTop: 26 }} />
    </>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6 },
  name: { flex: 1, fontFamily: fonts.displayMedium, fontSize: 19, color: colors.ink },
});
