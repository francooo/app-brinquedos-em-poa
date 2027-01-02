import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { API_URL } from '../src/api';
import { LinkRow, Screen } from '../src/components/Form';
import { Press } from '../src/components/ui';
import { colors, fonts, radii } from '../src/theme/tokens';

const QUESTIONS = [
  ['Como acho parques gratuitos?', 'Toque em “💚 Gratuitos” na tela Explorar. No Mapa, os pins verdes são os gratuitos e os amarelos são os pagos.'],
  ['Choveu! E agora?', 'No Mapa, abra o “Modo dia de chuva”. Ele mostra a previsão e filtra só os lugares que sabemos que são cobertos.'],
  ['Por que aparece “Não informado”?', 'Porque ainda não encontramos essa informação. Preferimos avisar a arriscar: confirme com o lugar antes de sair.'],
  ['De onde vêm os lugares?', 'Os parques e praças vêm do OpenStreetMap, um mapa público, e são atualizados toda semana. Outros são sugeridos pelas famílias.'],
  ['Posso sugerir um lugar?', 'Sim! Entre na sua conta e toque no botão + da tela Explorar. Conferimos se o endereço fica em Porto Alegre e o lugar entra na lista na hora. São até 3 sugestões por dia.'],
  ['Por que minha foto foi recusada?', 'Para proteger as crianças, o app não publica fotos com rostos. Tente uma foto só dos brinquedos ou do espaço.'],
  ['Vi algo errado ou ofensivo. O que faço?', 'Toque em “Denunciar” na avaliação, na foto ou no lugar sugerido. Com denúncias de 3 pessoas, o conteúdo sai do app.'],
  ['Preciso de conta?', 'Não para ver lugares, usar o mapa, salvar favoritos e montar o roteiro. A conta serve para avaliar, sugerir, enviar fotos e levar os favoritos para outro aparelho.'],
  ['O tempo até o lugar é exato?', 'Não. É uma estimativa pela distância, sem contar o trânsito. Toque em “Como chegar” para ver a rota no aplicativo de mapas.'],
  ['Como apago meus dados?', 'Em Configurações, toque em “Excluir minha conta”. Seu perfil, suas avaliações e suas fotos são apagados na hora.'],
] as const;

export default function Help() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Screen title="Ajuda ❓">
      {QUESTIONS.map(([question, answer]) => {
        const expanded = open === question;
        return (
          <View key={question} style={styles.item}>
            <Press onPress={() => setOpen(expanded ? null : question)} accessibilityLabel={question} accessibilityState={{ expanded }} style={styles.question}>
              <Text style={styles.questionText}>{question}</Text>
              <Text style={styles.sign}>{expanded ? '−' : '+'}</Text>
            </Press>
            {expanded && <Text style={styles.answer}>{answer}</Text>}
          </View>
        );
      })}
      <LinkRow label="🔒 Como cuidamos dos seus dados" onPress={() => void Linking.openURL(`${API_URL}/privacidade`)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { marginTop: 10, borderRadius: radii.input, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white },
  question: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10 },
  questionText: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20, color: colors.ink },
  sign: { fontFamily: fonts.bodyBold, fontSize: 18, color: '#6D28D9' },
  answer: { paddingHorizontal: 16, paddingBottom: 14, fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: '#374151' },
});
