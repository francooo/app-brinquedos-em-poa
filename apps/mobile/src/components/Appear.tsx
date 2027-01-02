import { type ReactNode, useEffect } from 'react';
import type { ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

interface Props {
  children: ReactNode;
  /** `rise` sobe até o lugar; `pop` cresce passando um pouco do tamanho. */
  motion?: 'rise' | 'pop';
  style?: ViewStyle;
}

/** Entrada animada que nunca esconde o conteúdo: se a animação não rodar, ele continua legível. */
export function Appear({ children, motion = 'rise', style }: Props) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) progress.value = withTiming(1, { duration: 320, easing: motion === 'pop' ? Easing.out(Easing.back(2)) : Easing.out(Easing.cubic) });
  }, [motion, progress, reduced]);
  const entrance = useAnimatedStyle(() =>
    motion === 'pop' ? { transform: [{ scale: 0.7 + 0.3 * progress.value }] } : { transform: [{ translateY: 18 * (1 - progress.value) }] },
  );
  return <Animated.View style={[style, entrance]}>{children}</Animated.View>;
}
