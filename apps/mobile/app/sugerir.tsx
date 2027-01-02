import { type FeatureKey, FEATURE_KEYS, type PlaceType, suggestionSchema } from '@brinca/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Text } from 'react-native';
import { api, errorMessage } from '../src/api';
import { useCelebrate } from '../src/components/Celebration';
import { Field, goBack, Input, Picks, Screen } from '../src/components/Form';
import { useToast } from '../src/components/Toast';
import { GradientButton, type as text } from '../src/components/ui';
import { gradients } from '../src/theme/tokens';

const TYPES: { value: PlaceType; label: string }[] = [
  { value: 'free', label: '💚 Gratuito' },
  { value: 'paid', label: '⭐ Pago' },
];
const SETTINGS = [
  { value: 'outdoor', label: '🌳 Ar livre' },
  { value: 'indoor', label: '🏠 Ambiente interno' },
] as const;
const AGES = [
  { value: 'baby', label: '👶 Bebês', range: [0, 2] },
  { value: 'small', label: '🧒 Pequenos', range: [1, 6] },
  { value: 'medium', label: '🎒 Médios', range: [4, 10] },
  { value: 'big', label: '🚀 Grandes', range: [6, 12] },
] as const;
const FEATURES: Record<FeatureKey, string> = {
  bathroom: '🚻 Banheiro',
  fenced: '🛡️ Cercado',
  shade: '⛱️ Sombra',
  accessible: '♿ Adaptado',
  parking: '🚗 Estacionamento',
  covered: '☔ Coberto',
};

type Setting = (typeof SETTINGS)[number]['value'];
type Age = (typeof AGES)[number]['value'];

export default function Suggest() {
  const toast = useToast();
  const celebrate = useCelebrate();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [placeType, setPlaceType] = useState<PlaceType>('free');
  const [setting, setSetting] = useState<Setting | null>(null);
  const [ages, setAges] = useState<Age[]>([]);
  const [features, setFeatures] = useState<FeatureKey[]>([]);
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    const ranges = AGES.filter((a) => ages.includes(a.value)).map((a) => a.range);
    const input = suggestionSchema.safeParse({
      name,
      address,
      type: placeType,
      outdoor: setting && setting === 'outdoor',
      ageMin: ranges.length ? Math.min(...ranges.map(([min]) => min)) : null,
      ageMax: ranges.length ? Math.max(...ranges.map(([, max]) => max)) : null,
      description,
      // O que não foi marcado fica "não informado", e não "não tem".
      features: Object.fromEntries(FEATURE_KEYS.map((key) => [key, features.includes(key) || null])),
    });
    if (!input.success) {
      toast(input.error.issues[0]?.message ?? 'Confira os campos.');
      return;
    }
    setBusy(true);
    try {
      await api.suggest(input.data);
      void queryClient.invalidateQueries({ queryKey: ['places'] });
      toast('🎉 Lugar publicado! Ele aparece na lista em instantes.');
      celebrate();
      goBack();
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Sugerir um lugar 🎈">
      <Text style={text.body}>Conhece uma pracinha ou um espaço kids que ainda não está no Brinca POA? Conte para as outras famílias!</Text>
      <Field label="Nome do lugar">
        <Input value={name} onChangeText={setName} maxLength={80} placeholder="Ex.: Pracinha da Praça XV" accessibilityLabel="Nome do lugar" />
      </Field>
      <Field label="Endereço" hint="Conferimos no mapa se ele fica em Porto Alegre.">
        <Input value={address} onChangeText={setAddress} maxLength={160} placeholder="Rua e número" accessibilityLabel="Endereço" />
      </Field>
      <Field label="Tipo">
        <Picks options={TYPES} selected={[placeType]} onToggle={setPlaceType} />
        <Picks options={SETTINGS} selected={setting ? [setting] : []} onToggle={(v) => setSetting((c) => (c === v ? null : v))} />
      </Field>
      <Field label="Para qual idade? (opcional)">
        <Picks options={AGES} selected={ages} onToggle={(v) => setAges((c) => (c.includes(v) ? c.filter((a) => a !== v) : [...c, v]))} palette={gradients.age} />
      </Field>
      <Field label="Estrutura (opcional)">
        <Picks
          options={FEATURE_KEYS.map((value) => ({ value, label: FEATURES[value] }))}
          selected={features}
          onToggle={(v) => setFeatures((c) => (c.includes(v) ? c.filter((f) => f !== v) : [...c, v]))}
          palette={gradients.free}
        />
      </Field>
      <Field label="O que tem por lá? (opcional)">
        <Input value={description} onChangeText={setDescription} multiline maxLength={400} placeholder="Balanço, escorregador, areia..." accessibilityLabel="Descrição" />
      </Field>
      <GradientButton label={busy ? 'Conferindo o endereço...' : 'Enviar sugestão 🎉'} disabled={busy} onPress={() => void send()} style={{ marginTop: 26 }} />
    </Screen>
  );
}
