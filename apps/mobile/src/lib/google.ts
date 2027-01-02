import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';

const CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
// Só no percurso do emulador, que não tem conta Google. A API real recusa este token.
const E2E = process.env.EXPO_PUBLIC_E2E === '1';

export const loginAvailable = E2E || Boolean(CLIENT_ID);

/** Abre a escolha de conta do Google. Devolve `null` quando a pessoa desiste. */
export async function askGoogle(): Promise<string | null> {
  if (E2E) return 'token-do-percurso';
  GoogleSignin.configure({ webClientId: CLIENT_ID });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) return null;
  if (!response.data.idToken) throw new Error('O Google não devolveu o token de login');
  return response.data.idToken;
}

/** Esquece a conta escolhida, para o próximo login perguntar de novo. */
export async function forgetGoogle(revoke: boolean): Promise<void> {
  if (E2E || !CLIENT_ID) return;
  try {
    GoogleSignin.configure({ webClientId: CLIENT_ID });
    if (revoke) await GoogleSignin.revokeAccess();
    await GoogleSignin.signOut();
  } catch (error) {
    console.warn('não foi possível esquecer a conta Google', error);
  }
}

export function googleErrorMessage(error: unknown): string | null {
  if (!isErrorWithCode(error)) return null;
  if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) return 'Atualize o Google Play Services para entrar.';
  return 'O Google não conseguiu abrir o login. Tente de novo daqui a pouco.';
}
