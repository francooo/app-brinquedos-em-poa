import type { Place } from '@brinca/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api';
import { lastChecked } from '../state/app';
import { colors, fonts, gradients, radii } from '../theme/tokens';
import { Confetti } from './Celebration';
import { Icon } from './Icon';
import { PlaceRow } from './PlaceRow';
import { GradientButton, type as text } from './ui';

const STEPS = ['🔍 Procurando novidades...', '🕐 Conferindo horários e endereços...', '📍 Organizando por bairro...'];
const STEP_MS = 650;
/** Arrastar mais que isso fecha o painel. */
const CLOSE_AFTER = 110;

type Result = { kind: 'loading' } | { kind: 'error' } | { kind: 'done'; fresh: Place[]; firstTime: boolean };

export function NewPlacesSheet({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [drag] = useState(() => new Animated.Value(0));
  const pan = useMemo(() => {
    const settle = () => Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) => dy > 6 && dy > Math.abs(dx),
      onPanResponderMove: (_, { dy }) => drag.setValue(Math.max(0, dy)),
      onPanResponderRelease: (_, { dy }) => (dy > CLOSE_AFTER ? onClose() : settle()),
      onPanResponderTerminate: settle,
    });
  }, [drag, onClose]);
  const [result, setResult] = useState<Result>({ kind: 'loading' });

  useEffect(() => {
    let active = true;
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length)), STEP_MS);
    const since = lastChecked.get();
    queryClient
      .fetchQuery({ queryKey: ['places'], queryFn: api.places, staleTime: 0 })
      .then((places) => {
        if (!active) return;
        const fresh = since === null ? [] : places.filter((p) => p.publishedAt !== null && Date.parse(p.publishedAt) > since);
        lastChecked.set(() => Date.now());
        setResult({ kind: 'done', fresh, firstTime: since === null });
      })
      .catch(() => active && setResult({ kind: 'error' }));
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [queryClient]);

  const finished = result.kind === 'error' || (result.kind === 'done' && step >= STEPS.length);

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={styles.dim} onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar" />
      <Animated.View {...pan.panHandlers} style={[styles.sheet, { paddingBottom: insets.bottom + 20, transform: [{ translateY: drag }] }]}>
        <View style={styles.handle} />
        {finished ? (
          <Outcome result={result} onOpen={onClose} />
        ) : (
          <>
            <Text style={styles.emoji} importantForAccessibility="no">🔭</Text>
            <Text style={styles.title}>Verificando lugares novos</Text>
            {STEPS.map((label, i) => (
              <View key={label} style={styles.step} accessible accessibilityLabel={`${label} ${i < step ? 'Pronto' : ''}`}>
                <View style={[styles.dot, i < step && { backgroundColor: '#15803D' }]}>
                  {i < step ? <Icon name="check" size={14} color={colors.white} /> : <Text style={styles.number}>{i + 1}</Text>}
                </View>
                <Text style={[text.body, i <= step && { color: colors.ink }]}>{label}</Text>
              </View>
            ))}
          </>
        )}
        {finished && <GradientButton label="Ver a lista" onPress={onClose} colors={gradients.verify} style={{ marginTop: 14 }} />}
      </Animated.View>
      {finished && result.kind === 'done' && result.fresh.length > 0 && <Confetti />}
    </Modal>
  );
}

function Outcome({ result, onOpen }: { result: Result; onOpen: () => void }) {
  if (result.kind !== 'done') {
    return <Message emoji="🧸" title="Não deu para verificar agora" body="Confira sua internet e tente de novo." />;
  }
  if (result.fresh.length === 0) {
    return (
      <Message
        emoji="✨"
        title="Tudo atualizado!"
        body={result.firstTime ? 'A partir de agora, mostramos aqui o que chegar de novo.' : 'Nenhum lugar novo por enquanto.'}
      />
    );
  }
  const one = result.fresh.length === 1;
  return (
    <>
      <Message emoji="🎉" title={one ? '1 lugar novo chegou!' : `${result.fresh.length} lugares novos chegaram!`} body="Já estão na sua lista." />
      <ScrollView style={{ maxHeight: 260 }}>
        {result.fresh.map((place) => (
          <PlaceRow key={place.id} place={place} onOpen={onOpen} />
        ))}
      </ScrollView>
    </>
  );
}

function Message({ emoji, title, body }: { emoji: string; title: string; body: string }) {
  return (
    <View accessibilityLiveRegion="polite">
      <Text style={styles.emoji} importantForAccessibility="no">{emoji}</Text>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      <Text style={[text.body, { textAlign: 'center', marginBottom: 12 }]}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(30,27,75,0.45)' },
  sheet: {
    marginTop: -radii.sheetTop, paddingHorizontal: 20, paddingTop: 12, backgroundColor: colors.cream,
    borderTopLeftRadius: radii.sheetTop, borderTopRightRadius: radii.sheetTop,
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#E5D9BE', marginBottom: 12 },
  emoji: { fontSize: 52, textAlign: 'center' },
  title: { fontFamily: fonts.display, fontSize: 21, color: colors.ink, textAlign: 'center', marginBottom: 6 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.line },
  number: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
});
