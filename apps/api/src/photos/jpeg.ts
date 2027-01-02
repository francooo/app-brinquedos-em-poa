const MAX_SIDE = 4096;
const SOI = 0xd8;
const EOI = 0xd9;
const SOS = 0xda;

const isApp = (marker: number) => marker >= 0xe0 && marker <= 0xef;
const ADOBE = 0xee;
const COMMENT = 0xfe;
/** Quadros que trazem as dimensões; os outros códigos da faixa são tabelas. */
const isFrame = (marker: number) => marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);

/**
 * Copia só o que é imagem. Localização, aparelho, data, miniatura e qualquer dado depois do fim ficam de fora.
 * Devolve `null` quando não é um JPEG válido.
 */
export function cleanJpeg(input: Uint8Array): Uint8Array<ArrayBuffer> | null {
  if (input[0] !== 0xff || input[1] !== SOI) return null;
  const kept: Uint8Array[] = [input.subarray(0, 2)];
  let at = 2;
  let hasFrame = false;
  let hasScan = false;

  while (at + 1 < input.length) {
    if (input[at] !== 0xff) return null;
    const marker = input[at + 1]!;
    if (marker === 0xff) {
      at += 1; // preenchimento permitido entre segmentos
      continue;
    }
    if (marker === EOI) {
      if (!hasFrame || !hasScan) return null;
      kept.push(input.subarray(at, at + 2));
      return concat(kept);
    }
    const length = (input[at + 2]! << 8) | input[at + 3]!;
    let end = at + 2 + length;
    if (!(length >= 2) || end > input.length) return null;
    if (isFrame(marker)) {
      if (length < 8) return null;
      const height = (input[at + 5]! << 8) | input[at + 6]!;
      const width = (input[at + 7]! << 8) | input[at + 8]!;
      if (!width || !height || width > MAX_SIDE || height > MAX_SIDE) return null;
      hasFrame = true;
    }
    if (marker === SOS) {
      hasScan = true;
      end = scanEnd(input, end);
    }
    // O segmento da Adobe diz como ler as cores e não identifica ninguém.
    if ((!isApp(marker) || marker === ADOBE) && marker !== COMMENT) kept.push(input.subarray(at, end));
    at = end;
  }
  return null;
}

/** Nos dados da imagem, FF só vale como marcador se não vier seguido de 00 ou de um reinício (D0 a D7). */
function scanEnd(input: Uint8Array, from: number): number {
  for (let i = from; i + 1 < input.length; i++) {
    if (input[i] !== 0xff) continue;
    const next = input[i + 1]!;
    if (next !== 0x00 && next !== 0xff && !(next >= 0xd0 && next <= 0xd7)) return i;
  }
  return input.length;
}

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((total, p) => total + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
