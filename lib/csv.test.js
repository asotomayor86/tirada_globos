import test from 'node:test';
import assert from 'node:assert/strict';
import { aCsv, deCsv } from './csv.js';

const tirador = { numero: 1, nombre: 'Ana "la rápida"; Pérez', categoria: 'pistola', infantil: true, series: { 1: 0, 3: 7 } };

test('lo exportado se vuelve a leer igual', () => {
  const { series, filas } = deCsv(aCsv({ config: { series: 3 }, tiradores: [tirador] }));
  assert.equal(series, 3);
  assert.deepEqual(filas, [{ ...tirador, series: [0, null, 7] }]);
});

test('admite comas como separador y rechaza otros archivos', () => {
  assert.equal(deCsv('numero,nombre,categoria,nino,serie1\n2,Luis,carabina,no,4').filas[0].series[0], 4);
  assert.throws(() => deCsv('a;b\n1;2'), /faltan columnas/);
  assert.throws(() => deCsv('numero;nombre;categoria;nino;serie1\n1;Eva;pistola;no;x'), /no es un número/);
});
