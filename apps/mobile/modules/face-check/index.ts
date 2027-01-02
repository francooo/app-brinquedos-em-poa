import { requireNativeModule } from 'expo';

interface FaceCheck {
  /** Quantos rostos aparecem na imagem. Roda no aparelho, sem internet. */
  countFaces(uri: string): Promise<number>;
}

export default requireNativeModule<FaceCheck>('FaceCheck');
