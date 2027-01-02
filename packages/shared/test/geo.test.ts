import { describe, expect, it } from 'vitest';
import {
  distanceKm, estimateTrip, formatAge, formatDistance, formatPrice, formatTrip, isInPortoAlegre, isNewPlace, mapPosition, zoneFromCoordinates,
} from '../src';

// Coordenadas aproximadas, suficientes para conferir a orientação do mapa.
const redencao = { lat: -30.038, lng: -51.215 };
const germania = { lat: -30.022, lng: -51.158 };
const ipanema = { lat: -30.137, lng: -51.232 };
const sarandi = { lat: -29.99, lng: -51.13 };

describe('geografia', () => {
  it('calcula distância', () => {
    expect(distanceKm(redencao, redencao)).toBe(0);
    expect(distanceKm(redencao, germania)).toBeCloseTo(5.8, 0);
  });

  it('estima o tempo a pé ou de carro', () => {
    expect(estimateTrip(0)).toEqual({ mode: 'walk', minutes: 1 });
    expect(formatTrip(1)).toBe('🚶 cerca de 17 min a pé');
    expect(formatTrip(5)).toBe('🚗 cerca de 19 min de carro');
    for (const km of [null, undefined, 300]) expect(formatTrip(km)).toBeNull();
  });

  it('identifica a zona', () => {
    expect([redencao, germania, ipanema, sarandi].map(zoneFromCoordinates)).toEqual(['centro', 'leste', 'sul', 'norte']);
  });

  it('respeita norte em cima e leste à direita', () => {
    expect(mapPosition(sarandi).mapY).toBeLessThan(mapPosition(redencao).mapY);
    expect(mapPosition(redencao).mapY).toBeLessThan(mapPosition(ipanema).mapY);
    expect(mapPosition(redencao).mapX).toBeLessThan(mapPosition(germania).mapX);
  });

  it('mantém o pin dentro do desenho', () => {
    for (const point of [{ lat: -29, lng: -52 }, { lat: -31, lng: -50 }]) {
      const { mapX, mapY } = mapPosition(point);
      expect(mapX).toBeGreaterThanOrEqual(20);
      expect(mapX).toBeLessThanOrEqual(93);
      expect(mapY).toBeGreaterThanOrEqual(7);
      expect(mapY).toBeLessThanOrEqual(79);
    }
  });

  it('recusa outras cidades', () => {
    expect(isInPortoAlegre(redencao)).toBe(true);
    expect(isInPortoAlegre({ lat: -29.17, lng: -51.18 })).toBe(false);
  });
});

describe('textos', () => {
  it('descreve a idade', () => {
    expect(formatAge({ ageMin: null, ageMax: null })).toBeNull();
    expect(formatAge({ ageMin: 0, ageMax: 99 })).toBe('Todas as idades');
    expect(formatAge({ ageMin: 2, ageMax: 10 })).toBe('2–10 anos');
    expect(formatAge({ ageMin: 1, ageMax: null })).toBe('A partir de 1 ano');
  });

  it('descreve preço e distância', () => {
    expect(formatPrice({ type: 'free', priceLabel: null })).toBe('Gratuito');
    expect(formatPrice({ type: 'paid', priceLabel: null })).toBe('Pago');
    expect(formatPrice({ type: 'paid', priceLabel: 'R$ 49' })).toBe('Pago · R$ 49');
    expect(formatDistance(0.43)).toBe('450 m');
    expect(formatDistance(2.84)).toBe('2,8 km');
  });

  it('marca como novo por 14 dias', () => {
    const now = Date.parse('2027-01-20T00:00:00Z');
    expect(isNewPlace({ publishedAt: '2027-01-10T00:00:00Z' }, now)).toBe(true);
    expect(isNewPlace({ publishedAt: '2027-01-01T00:00:00Z' }, now)).toBe(false);
    expect(isNewPlace({ publishedAt: null }, now)).toBe(false);
  });
});
