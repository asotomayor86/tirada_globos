import { query } from '@/lib/db';
import { BadRequest, handle } from '@/lib/api';
import { CATEGORIAS } from '@/lib/ranking';

function limpiar(nombre) {
  const limpio = String(nombre ?? '').trim().replace(/\s+/g, ' ');
  if (!limpio || limpio.length > 80) throw new BadRequest('Escribe el nombre completo (máx. 80 letras)');
  return limpio;
}

export const POST = handle(async ({ nombre, categorias }) => {
  const limpio = limpiar(nombre);
  const elegidas = Object.keys(CATEGORIAS).filter((c) => categorias?.includes(c));
  if (!elegidas.length) throw new BadRequest('Marca al menos una categoría');

  const repetidas = [];
  for (const categoria of elegidas) {
    const filas = await query(
      'INSERT INTO tiradores (categoria, nombre) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING id',
      [categoria, limpio],
    );
    if (!filas.length) repetidas.push(CATEGORIAS[categoria]);
  }
  if (repetidas.length === elegidas.length) {
    throw new BadRequest(`${limpio} ya estaba en ${repetidas.join(' y ')}`);
  }
  return { nombre: limpio, repetidas };
});

export const PATCH = handle(async ({ id, nombre }) => {
  const limpio = limpiar(nombre);
  try {
    await query('UPDATE tiradores SET nombre = $1 WHERE id = $2', [limpio, id]);
  } catch (error) {
    if (error.code === '23505') throw new BadRequest('Ya hay alguien con ese nombre en la categoría');
    throw error;
  }
});

export const DELETE = handle(async ({ id }) => {
  await query('DELETE FROM tiradores WHERE id = $1', [id]);
});
