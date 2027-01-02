import { spokenQuery } from '@brinca/shared';
import { type ExpoSpeechRecognitionErrorCode, ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { colors, fonts, gradients, radii } from '../theme/tokens';
import { Icon } from './Icon';
import { Press } from './ui';

const SILENCE = '🎤 Não ouvimos nada. Tente de novo mais perto do celular.';
const PROBLEMS: Partial<Record<ExpoSpeechRecognitionErrorCode, string>> = {
  'not-allowed': '🎤 Para buscar por voz, permita o uso do microfone.',
  'no-speech': SILENCE,
  'speech-timeout': SILENCE,
  network: '🎤 A busca por voz precisa de internet neste celular.',
  'service-not-allowed': '🎤 Este celular não tem um serviço de voz ativo.',
  'language-not-supported': '🎤 O serviço de voz deste celular não tem português.',
};
const FAILED = '🎤 A busca por voz não funcionou agora. Digite o nome do lugar.';

interface Props {
  onText: (query: string) => void;
  /** Recebe uma mensagem quando a escuta termina sem resultado por algum problema. */
  onClose: (problem?: string) => void;
}

/** Escuta enquanto estiver na tela; ao sair, o microfone é desligado. */
export function VoiceSearch({ onText, onClose }: Props) {
  const [heard, setHeard] = useState('');
  const closed = useRef(false);
  const close = (problem?: string) => {
    if (closed.current) return;
    closed.current = true;
    onClose(problem);
  };

  useSpeechRecognitionEvent('result', ({ results, isFinal }) => {
    const transcript = results[0]?.transcript ?? '';
    setHeard(transcript);
    if (!isFinal || closed.current) return;
    const query = spokenQuery(transcript);
    if (query) onText(query);
    close(query ? undefined : SILENCE);
  });
  useSpeechRecognitionEvent('error', ({ error }) => close(error === 'aborted' ? undefined : (PROBLEMS[error] ?? FAILED)));
  useSpeechRecognitionEvent('end', () => close(SILENCE));

  const fail = useRef(close);
  useEffect(() => {
    let active = true;
    ExpoSpeechRecognitionModule.requestMicrophonePermissionsAsync()
      .then(({ granted }) => {
        if (!active) return;
        if (!granted) fail.current(PROBLEMS['not-allowed']);
        else ExpoSpeechRecognitionModule.start({ lang: 'pt-BR', interimResults: true, maxAlternatives: 1 });
      })
      .catch(() => active && fail.current(FAILED));
    return () => {
      active = false;
      ExpoSpeechRecognitionModule.abort();
    };
  }, []);

  return (
    <Modal transparent animationType="fade" onRequestClose={() => close()} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.overlay}>
        <Microphone />
        <Text style={styles.title} accessibilityLiveRegion="polite">
          {heard || 'Estou ouvindo...'}
        </Text>
        <Text style={styles.hint}>Fale o nome de um parque ou bairro</Text>
        <Press onPress={() => close()} style={styles.cancel}>
          <Text style={styles.cancelText}>Cancelar</Text>
        </Press>
      </View>
    </Modal>
  );
}

function Microphone() {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!reduced) scale.value = withRepeat(withTiming(1.12, { duration: 650 }), -1, true);
  }, [reduced, scale]);
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={pulse}>
      <LinearGradient colors={gradients.chip} style={styles.mic}>
        <Icon name="mic" size={46} color={colors.white} />
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, backgroundColor: 'rgba(30,27,75,0.86)' },
  mic: { width: 104, height: 104, borderRadius: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.white },
  title: { marginTop: 26, fontFamily: fonts.display, fontSize: 22, color: colors.white, textAlign: 'center' },
  hint: { marginTop: 8, fontFamily: fonts.body, fontSize: 14, color: '#E0E7FF', textAlign: 'center' },
  cancel: { marginTop: 28, minHeight: 46, justifyContent: 'center', paddingHorizontal: 26, borderRadius: radii.full, backgroundColor: colors.white },
  cancelText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
});
