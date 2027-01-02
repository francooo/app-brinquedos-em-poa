import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatMoment } from '../lib/dates';
import { allowReminder, scheduleReminder } from '../reminder';
import { reminderOn, useStore } from '../state/app';
import { colors, fonts, radii } from '../theme/tokens';
import { useToast } from './Toast';
import { Press } from './ui';

export function ReminderRow() {
  const on = useStore(reminderOn);
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (!on && !(await allowReminder())) {
      toast('🔔 Para receber o lembrete, permita as notificações nas configurações do celular.');
      return;
    }
    reminderOn.set(() => !on);
    const date = await scheduleReminder();
    if (on) toast('🔕 Lembrete desligado.');
    else toast(date ? `🔔 Vamos lembrar: ${formatMoment(date)}.` : '🔔 Ligado! Vale a partir do próximo roteiro que você salvar.');
  };
  const press = () => {
    setBusy(true);
    toggle()
      .catch((error: unknown) => {
        console.warn('lembrete não agendado', error);
        reminderOn.set(() => on);
        toast('Não deu para mudar o lembrete agora.');
      })
      .finally(() => setBusy(false));
  };

  return (
    <Press onPress={press} disabled={busy} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel="Lembrete do roteiro" style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>🔔 Lembrete do roteiro</Text>
        <Text style={styles.hint}>Na véspera do fim de semana, só neste aparelho</Text>
      </View>
      <Text style={[styles.state, on && { color: '#166534' }]}>{on ? 'Ligado' : 'Desligado'}</Text>
    </Press>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, marginTop: 10,
    borderRadius: radii.input, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white,
  },
  label: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  hint: { marginTop: 2, fontFamily: fonts.body, fontSize: 12.5, color: colors.muted },
  state: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: colors.muted },
});
