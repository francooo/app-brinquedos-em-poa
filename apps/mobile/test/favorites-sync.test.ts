import { expect, it } from 'vitest';
import { merge, parsePending, settle, toChanges } from '../src/state/favorites-sync';

it('separa o que entra do que sai', () => {
  expect(toChanges({ a: true, b: false })).toEqual({ add: ['a'], remove: ['b'] });
});

it('mantém o que mudou durante o envio', () => {
  const sent = { a: true, b: true };
  expect(settle({ a: false, b: true, c: true }, sent)).toEqual({ a: false, c: true });
});

it('a conta manda, com as mudanças locais por cima', () => {
  expect(merge(['x', 'y'], { y: false, z: true, x: true })).toEqual(['z', 'x']);
});

it('descarta dado gravado inválido', () => {
  expect(parsePending({ a: true, b: 'sim' })).toEqual({ a: true });
  expect(parsePending(null)).toEqual({});
});
