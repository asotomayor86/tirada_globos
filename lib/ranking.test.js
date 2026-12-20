import test from 'node:test';
import assert from 'node:assert/strict';
import { clasificar } from './ranking.js';

const t = (nombre, ...globos) => ({
  nombre,
  categoria: 'pistola',
  series: Object.fromEntries(globos.map((g, i) => [i + 1, g])),
});

test('ordena por total y desempata por las últimas series', () => {
  const filas = clasificar([t('A', 5, 5), t('B', 4, 6), t('C', 9, 9), t('D')], 'pistola', 4);
  assert.deepEqual(filas.map((f) => [f.nombre, f.puesto]), [['C', 1], ['B', 2], ['A', 3], ['D', null]]);
});

test('empate total comparte puesto', () => {
  const filas = clasificar([t('A', 3), t('B', 3), t('C', 1)], 'pistola', 4);
  assert.deepEqual(filas.map((f) => f.puesto), [1, 1, 3]);
});

test('los niños se clasifican aparte', () => {
  const tiradores = [t('Adulto', 5), { ...t('Peque', 9), infantil: true }];
  assert.deepEqual(clasificar(tiradores, 'pistola', 4).map((f) => f.nombre), ['Adulto']);
  assert.deepEqual(clasificar(tiradores, 'pistola', 4, true).map((f) => f.nombre), ['Peque']);
});

test('ignora las series por encima del número configurado', () => {
  assert.equal(clasificar([t('A', 1, 2, 3)], 'pistola', 2)[0].total, 3);
});
