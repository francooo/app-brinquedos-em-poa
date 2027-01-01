import type { Place } from '@brinca/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { colors, fonts, radii, shadows } from '../theme/tokens';

interface Props {
  places: readonly Place[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  height: number;
}

const LABELS = [
  { text: 'Zona Norte', left: '58%', top: '3%' },
  { text: 'Centro', left: '27%', top: '33%' },
  { text: 'Zona Leste', left: '70%', top: '46%' },
  { text: 'Zona Sul', left: '52%', top: '72%' },
] as const;

export function CityMap({ places, selectedId, onSelect, height }: Props) {
  const pinned = places.flatMap((p) => (p.mapX === null || p.mapY === null ? [] : [{ place: p, x: p.mapX, y: p.mapY }]));
  // Com muitos lugares, os gratuitos viram pontos: pins inteiros cobririam o mapa.
  const crowded = pinned.length > CROWDED;
  // Pagos, mais raros, e o selecionado ficam por cima dos vizinhos.
  const layer = ({ id, type }: Place) => (id === selectedId ? 2 : type === 'paid' ? 1 : 0);
  pinned.sort((a, b) => layer(a.place) - layer(b.place));

  return (
    <LinearGradient colors={['#D9F99D', '#BBF7D0', '#A5F3FC']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.map, shadows.card, { height }]}>
      <Scenery />
      {LABELS.map(({ text, left, top }) => (
        <Text key={text} style={[styles.label, { left, top }]} importantForAccessibility="no">
          {text}
        </Text>
      ))}
      <Text style={styles.lake} importantForAccessibility="no" numberOfLines={1}>
        LAGO GUAÍBA
      </Text>
      {pinned.map(({ place, x, y }) => (
        <Pin key={place.id} place={place} x={x} y={y} selected={place.id === selectedId} dot={crowded && place.type === 'free' && place.id !== selectedId} onPress={() => onSelect(place.id)} />
      ))}
    </LinearGradient>
  );
}

/** Desenho do kit espelhado: em Porto Alegre, o Guaíba fica a oeste. */
function Scenery() {
  const shore = 'M300 480 C290 380 330 330 315 250 C305 195 340 150 330 90 C325 55 340 20 338 0';
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 393 480" preserveAspectRatio="none">
      <G transform="translate(393 0) scale(-1 1)">
        <Path d={`${shore} L393 0 L393 480 Z`} fill="#4CC9F0" opacity={0.85} />
        <Path d={shore} fill="none" stroke="#00BBF9" strokeWidth={3.5} />
        <G stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.85}>
          <Path d="M0 120 C120 105 240 135 328 95" />
          <Path d="M0 230 C130 215 230 245 310 215" />
          <Path d="M0 345 C120 330 220 360 300 335" />
          <Path d="M70 0 C85 150 60 320 95 480" />
          <Path d="M175 0 C165 160 195 320 180 480" />
          <Path d="M265 0 C255 140 280 300 262 480" />
        </G>
        <G stroke="#FDE68A" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.9}>
          <Path d="M0 175 C130 160 240 190 320 155" />
          <Path d="M0 290 C120 275 230 305 305 280" />
        </G>
        <G fill="#86EFAC" opacity={0.8}>
          <Circle cx={55} cy={60} r={16} />
          <Circle cx={230} cy={55} r={13} />
          <Circle cx={120} cy={410} r={18} />
          <Circle cx={250} cy={425} r={12} />
          <Circle cx={40} cy={300} r={11} />
        </G>
      </G>
    </Svg>
  );
}

interface PinProps {
  place: Place;
  x: number;
  y: number;
  selected: boolean;
  dot: boolean;
  onPress: () => void;
}

function Pin({ place, x, y, selected, dot, onPress }: PinProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${place.name}, ${place.type === 'free' ? 'gratuito' : 'pago'}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={4}
      style={[dot ? styles.dot : styles.pinArea, { left: `${x}%`, top: `${y}%` }]}
    >
      {selected && <Pulse />}
      {!dot && (
        <View style={[styles.pin, { backgroundColor: place.type === 'free' ? colors.parkgreen : colors.sunyellow }, selected && { transform: [{ rotate: '-45deg' }, { scale: 1.18 }] }]}>
          <Text style={styles.pinEmoji} allowFontScaling={false}>
            {place.emoji}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

function Pulse() {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!reduced) progress.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.out(Easing.ease) }), -1);
  }, [progress, reduced]);
  const ring = useAnimatedStyle(() => ({ opacity: 1 - progress.value, transform: [{ scale: 1 + 0.9 * progress.value }] }));
  return <Animated.View style={[styles.pulse, ring]} />;
}

const PIN = 42;
const DOT = 18;
const CROWDED = 40;
const styles = StyleSheet.create({
  map: { overflow: 'hidden', borderRadius: radii.card, borderWidth: 1.5, borderColor: '#D9EAD3' },
  label: { position: 'absolute', fontFamily: fonts.bodyBold, fontSize: 10.5, letterSpacing: 0.6, textTransform: 'uppercase', color: '#3F5E38' },
  lake: {
    position: 'absolute', left: -38, top: '52%', width: 130, textAlign: 'center', fontFamily: fonts.bodyBold, fontSize: 11,
    letterSpacing: 2, color: '#075985', transform: [{ rotate: '-90deg' }],
  },
  pinArea: { position: 'absolute', width: PIN, height: PIN, marginLeft: -PIN / 2, marginTop: -PIN / 2 },
  dot: {
    position: 'absolute', width: DOT, height: DOT, marginLeft: -DOT / 2, marginTop: -DOT / 2, borderRadius: DOT / 2, borderWidth: 2,
    borderColor: colors.white, backgroundColor: colors.parkgreen,
  },
  pin: {
    flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: PIN / 2, borderBottomLeftRadius: 6, borderWidth: 2.5,
    borderColor: colors.white, transform: [{ rotate: '-45deg' }], boxShadow: '0px 6px 12px -4px rgba(15, 23, 42, 0.5)',
  },
  pinEmoji: { fontSize: 18, transform: [{ rotate: '45deg' }] },
  pulse: { position: 'absolute', inset: 0, borderRadius: PIN / 2, borderWidth: 3, borderColor: colors.purple },
});
