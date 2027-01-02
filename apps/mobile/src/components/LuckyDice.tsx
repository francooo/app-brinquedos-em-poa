import type { PlaceWithDistance } from '@brinca/shared';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { colors, fonts, gradients } from '../theme/tokens';
import { useCelebrate } from './Celebration';
import { PlaceRow } from './PlaceRow';
import { useToast } from './Toast';
import { GradientButton } from './ui';

const ROLL_MS = 850;

/** Sorteia só entre os lugares que passaram pelos filtros atuais. */
export function LuckyDice({ pool }: { pool: readonly PlaceWithDistance[] }) {
  const toast = useToast();
  const celebrate = useCelebrate();
  const reduced = useReducedMotion();
  const turn = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [rolling, setRolling] = useState(false);
  const [chosenId, setChosenId] = useState<string | null>(null);
  // Se os filtros mudarem, um sorteio que não vale mais some da tela.
  const chosen = pool.find((p) => p.id === chosenId);
  useEffect(() => () => clearTimeout(timer.current), []);

  const roll = () => {
    if (pool.length === 0) {
      toast('🧸 Nenhum lugar com esses filtros...');
      return;
    }
    const others = pool.length > 1 ? pool.filter((p) => p.id !== chosenId) : pool;
    const next = others[Math.floor(Math.random() * others.length)]!;
    setRolling(true);
    setChosenId(null);
    if (!reduced) turn.value = withSequence(withTiming(1, { duration: ROLL_MS }), withTiming(0, { duration: 0 }));
    timer.current = setTimeout(() => {
      setRolling(false);
      setChosenId(next.id);
      AccessibilityInfo.announceForAccessibility(`O dado escolheu: ${next.name}`);
      celebrate();
    }, ROLL_MS);
  };

  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 360}deg` }, { scale: 1 + 0.25 * Math.sin(turn.value * Math.PI) }] }));

  return (
    <View style={styles.box}>
      <View style={styles.line}>
        <Animated.Text style={[styles.dice, spin]} importantForAccessibility="no">🎲</Animated.Text>
        <Text style={styles.title}>Não sabe onde ir?</Text>
        <GradientButton label={rolling ? 'Sorteando...' : chosen ? 'Jogar de novo' : 'Jogar o dado'} compact disabled={rolling} colors={gradients.paid} onPress={roll} />
      </View>
      {chosen && (
        <Animated.View entering={ZoomIn.duration(300)} style={{ marginTop: 10 }}>
          <Text style={styles.result}>O dado escolheu 🎉</Text>
          <PlaceRow place={chosen} style={{ marginBottom: 0 }} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 12, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 24, borderWidth: 2, borderStyle: 'dashed', borderColor: '#F9A8D4', backgroundColor: '#FFF7ED' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dice: { fontSize: 30, lineHeight: 38 },
  title: { flex: 1, fontFamily: fonts.displayMedium, fontSize: 15, color: colors.ink },
  result: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink, marginBottom: 8 },
});
