import {
  AndroidImportance, cancelScheduledNotificationAsync, requestPermissionsAsync, SchedulableTriggerInputTypes, scheduleNotificationAsync,
  setNotificationChannelAsync, setNotificationHandler, useLastNotificationResponse,
} from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { reminderTime } from './lib/dates';
import { reminderOn, savedPlan } from './state/app';

const ID = 'roteiro';

// Sem isto, o lembrete não aparece com o app aberto.
setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Agenda no aparelho o lembrete do roteiro salvo, no lugar do anterior. Devolve quando ele vai tocar. */
export async function scheduleReminder(): Promise<Date | null> {
  await cancelScheduledNotificationAsync(ID);
  const plan = savedPlan.get();
  const date = plan && reminderOn.get() ? reminderTime(plan.saturday, new Date()) : null;
  if (!date) return null;
  await scheduleNotificationAsync({
    identifier: ID,
    content: { title: '🎡 O fim de semana chegou!', body: 'Seu roteiro no Brinca POA está salvo. Toque para ver.' },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date, channelId: ID },
  });
  return date;
}

/** Devolve `false` quando a pessoa não permite notificações. */
export async function allowReminder(): Promise<boolean> {
  // O Android só pergunta depois que existe um canal.
  await setNotificationChannelAsync(ID, { name: 'Lembrete do roteiro', importance: AndroidImportance.DEFAULT });
  return (await requestPermissionsAsync()).granted;
}

/** Tocar no lembrete abre o roteiro. */
export function useReminderTap(): void {
  const response = useLastNotificationResponse();
  const tapped = response?.notification.request.identifier === ID ? response.notification.date : null;
  useEffect(() => {
    if (tapped !== null) router.push('/roteiro');
  }, [tapped]);
}
