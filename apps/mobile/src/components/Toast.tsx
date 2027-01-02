import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radii } from '../theme/tokens';
import { Appear } from './Appear';

const ToastContext = createContext<(message: string) => void>(() => undefined);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const insets = useSafeAreaInsets();

  const show = useCallback((next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    AccessibilityInfo.announceForAccessibility(next);
    timer.current = setTimeout(() => setMessage(null), 2600);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {message !== null && (
        <View pointerEvents="none" style={[styles.place, { bottom: insets.bottom + 92 }]}>
          <Appear key={message} style={styles.toast}>
            <Text style={styles.text}>{message}</Text>
          </Appear>
        </View>
      )}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  toast: {
    maxWidth: '88%', paddingHorizontal: 18, paddingVertical: 12,
    borderRadius: radii.card, backgroundColor: colors.ink,
  },
  text: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.white, textAlign: 'center' },
});
