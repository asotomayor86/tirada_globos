import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { asignar, formatear, separar } from './numeros.js';

test('separa el número escrito entre paréntesis', () => {
  assert.deepEqual(separar('Pedro Girona (1)'), { nombre: 'Pedro Girona', numero: 1 });
  assert.deepEqual(separar('Pedro Girona'), { nombre: 'Pedro Girona', numero: null });
  assert.equal(formatear(7), '07');
});

test('rellena los números sin repetirlos', async () => {
  const db = new PGlite();
  const query = async (sql, params) => (await db.query(sql, params)).rows;
  await query('CREATE TABLE tiradores (id SERIAL PRIMARY KEY, categoria TEXT, nombre TEXT, numero INTEGER)');
  await query('CREATE TABLE config (clave TEXT PRIMARY KEY, valor INTEGER)');
  for (const [c, n] of [['c', 'Ana (2)'], ['p', 'Ana (2)'], ['p', 'Luis'], ['c', 'Eva (1)']]) {
    await query('INSERT INTO tiradores (categoria, nombre) VALUES ($1, $2)', [c, n]);
  }
  await asignar(query);
  await asignar(query);
  const filas = await query('SELECT nombre, numero FROM tiradores ORDER BY id');
  assert.deepEqual(filas.map((f) => [f.nombre, f.numero]), [['Ana', 2], ['Ana', 2], ['Luis', 3], ['Eva', 1]]);
  assert.equal((await query('SELECT valor FROM config'))[0].valor, 3);
});
