import test from 'node:test';
import assert from 'node:assert/strict';
import { azar, destino, dosRenglones, numeroEn } from './sorteo.js';

test('la ruleta se detiene en el número elegido', () => {
  for (const maximo of [1, 2, 7, 36, 500, 10_000]) {
    let grados = 0;
    for (let i = 0; i < 200; i++) {
      const numero = azar(maximo) + 1;
      grados = destino(grados, numero, maximo, 0.15 + Math.random() * 0.7);
      assert.equal(numeroEn(grados, maximo), numero);
    }
  }
});

test('salen todos los números y ninguno fuera de rango', () => {
  const vistos = new Set(Array.from({ length: 1000 }, () => azar(6)));
  assert.deepEqual([...vistos].sort(), [0, 1, 2, 3, 4, 5]);
});

test('reparte los nombres en dos renglones equilibrados', () => {
  assert.deepEqual(dosRenglones('Eva Osuna'), ['Eva', 'Osuna']);
  assert.deepEqual(dosRenglones('Francisco Javier Sánchez Villanueva'), ['Francisco Javier', 'Sánchez Villanueva']);
  assert.deepEqual(dosRenglones('Shakira'), ['Shakira', '']);
});
