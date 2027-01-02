import { PHOTO_MAX_SIDE } from '@brinca/shared';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';
import FaceCheck from '../../modules/face-check';
import { API_URL } from '../api';

// No percurso do emulador, a API falsa fornece as imagens: primeiro uma com rosto, depois uma sem.
const E2E = process.env.EXPO_PUBLIC_E2E === '1';
let picks = 0;

export interface ReadyPhoto {
  uri: string;
  base64: string;
}

async function pick(): Promise<{ uri: string; width: number; height: number } | null> {
  if (E2E) return { uri: `${API_URL}/e2e/${picks++ === 0 ? 'rosto' : 'parque'}.png`, width: 512, height: 512 };
  const result = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  return result.canceled ? null : (result.assets[0] ?? null);
}

/**
 * Escolhe e prepara uma foto. Gravar de novo em JPEG reduz o tamanho e descarta a localização.
 * Se a verificação de rostos falhar, a função falha junto: sem verificar, nada é enviado.
 */
export async function choosePhoto(): Promise<ReadyPhoto | 'face' | null> {
  const picked = await pick();
  if (!picked) return null;
  const context = ImageManipulator.manipulate(picked.uri);
  if (Math.max(picked.width, picked.height) > PHOTO_MAX_SIDE) {
    context.resize(picked.width > picked.height ? { width: PHOTO_MAX_SIDE } : { height: PHOTO_MAX_SIDE });
  }
  const image = await context.renderAsync();
  const { uri, base64 } = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!base64) throw new Error('a foto não pôde ser lida');
  return (await FaceCheck.countFaces(uri)) > 0 ? 'face' : { uri, base64 };
}
