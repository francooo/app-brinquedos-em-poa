import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors } from '../theme/tokens';

const PALETTE = [colors.pink, colors.sunyellow, colors.skyblue, colors.parkgreen, colors.purple, colors.coral, colors.sunorange];
const TOTAL_MS = 3200;

interface Piece {
  left: number;
  width: number;
  height: number;
  radius: number;
  color: string;
  /** Início e duração da queda, como fração do tempo total. */
  start: number;
  span: number;
  turns: number;
}

const between = (min: number, max: number) => min + Math.random() * (max - min);

const createPieces = (count: number): Piece[] =>
  Array.from({ length: count }, (_, i) => {
    const size = between(7, 14);
    return {
      left: between(0, 100),
      width: size,
      height: size * between(0.5, 1.2),
      radius: Math.random() > 0.5 ? size : 3,
      color: PALETTE[i % PALETTE.length]!,
      start: between(0, 0.2),
      span: between(0.5, 0.8),
      turns: between(1, 2.5),
    };
  });

const CelebrationContext = createContext<() => void>(() => undefined);
/** Solta confete sobre o app inteiro. */
export const useCelebrate = () => useContext(CelebrationContext);

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [round, setRound] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const celebrate = useCallback(() => {
    clearTimeout(timer.current);
    setRound((current) => current + 1);
    timer.current = setTimeout(() => setRound(0), TOTAL_MS);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <CelebrationContext.Provider value={celebrate}>
      {children}
      {round > 0 && <Confetti key={round} />}
    </CelebrationContext.Provider>
  );
}

export function Confetti({ count = 40 }: { count?: number }) {
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const [pieces] = useState(() => createPieces(count));
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!reduced) progress.value = withTiming(1, { duration: TOTAL_MS, easing: Easing.linear });
  }, [progress, reduced]);

  if (reduced) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants">
      {pieces.map((piece, i) => (
        <Falling key={i} piece={piece} progress={progress} distance={height} />
      ))}
    </View>
  );
}

function Falling({ piece, progress, distance }: { piece: Piece; progress: SharedValue<number>; distance: number }) {
  const { start, span, turns } = piece;
  const motion = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (progress.value - start) / span));
    return { opacity: t === 1 ? 0 : 1, transform: [{ translateY: -30 + t * (distance + 60) }, { rotate: `${t * turns * 360}deg` }] };
  });
  return (
    <Animated.View
      style={[{ position: 'absolute', top: 0, left: `${piece.left}%`, width: piece.width, height: piece.height, borderRadius: piece.radius, backgroundColor: piece.color }, motion]}
    />
  );
}
