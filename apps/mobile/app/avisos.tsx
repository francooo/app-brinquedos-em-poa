import { formatPrice, type Notice } from '@brinca/shared';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../src/components/Form';
import { openPlace } from '../src/components/PlaceCard';
import { EmptyState, GradientButton, Press, type as text } from '../src/components/ui';
import { useNotices } from '../src/hooks/useNotices';
import { colors, fonts, gradients, radii } from '../src/theme/tokens';

function present(notice: Notice): { emoji: string; title: string; body: string; open: () => void } {
  switch (notice.kind) {
    case 'rain':
      return {
        emoji: '🌧️',
        title: `${notice.when} pode chover`,
        body: `${notice.rainChance === null ? '' : `Chance de ${notice.rainChance}%. `}Veja lugares cobertos para salvar o passeio.`,
        open: () => router.push('/chuva'),
      };
    case 'plan':
      return { emoji: '🗓️', title: 'Seu roteiro do fim de semana está pronto', body: 'Toque para ver os lugares e horários.', open: () => router.push('/roteiro') };
    case 'place':
      return {
        emoji: notice.place.emoji,
        title: `${notice.place.name} chegou!`,
        body: `${formatPrice(notice.place)}, em ${notice.place.neighborhood}. Que tal conhecer?`,
        open: () => openPlace(notice.place.id),
      };
  }
}

export default function Notices() {
  const { notices, unread, markRead, homeNeighborhood } = useNotices();
  return (
    <Screen title="Avisos 🔔">
      <Text style={text.body}>
        {homeNeighborhood ? `Lugares novos em ${homeNeighborhood}, chuva e seu roteiro.` : 'Lugares novos, chuva e seu roteiro. Com seu bairro no perfil, mostramos só os lugares de lá.'}
      </Text>
      {unread.length > 0 && (
        <GradientButton label="Marcar tudo como lido" compact colors={gradients.primary} onPress={() => markRead(unread.map((n) => n.id))} style={{ alignSelf: 'flex-start', marginTop: 12 }} />
      )}
      {notices.length === 0 && <EmptyState emoji="🎈" title="Nenhum aviso agora" text="Quando chegar um lugar novo ou a previsão for de chuva, contamos aqui." />}
      {notices.map((notice) => {
        const { emoji, title, body, open } = present(notice);
        const isNew = unread.includes(notice);
        return (
          <Press
            key={notice.id}
            onPress={() => {
              markRead([notice.id]);
              open();
            }}
            accessibilityLabel={`${isNew ? 'Não lido. ' : ''}${title}. ${body}`}
            style={[styles.item, isNew ? styles.unread : undefined]}
          >
            <Text style={styles.emoji}>{emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.body}>{body}</Text>
            </View>
            {isNew && <View style={styles.dot} />}
          </Press>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, padding: 14, borderRadius: 20, borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: colors.white,
  },
  unread: { borderColor: '#F9A8D4', backgroundColor: '#FFF7FA' },
  emoji: { fontSize: 26, lineHeight: 34 },
  title: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20, color: colors.ink },
  body: { marginTop: 2, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.muted },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.coral },
});
