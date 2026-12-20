import { query } from '@/lib/db';
import { BadRequest, handle } from '@/lib/api';
import { CATEGORIAS } from '@/lib/ranking';

function limpiar(nombre) {
  const limpio = String(nombre ?? '').trim().replace(/\s+/g, ' ');
  if (!limpio || limpio.length > 80) throw new BadRequest('Escribe el nombre completo (máx. 80 letras)');
  return limpio;
}

export const POST = handle(async ({ nombre, categorias, infantil }) => {
  const limpio = limpiar(nombre);
  const elegidas = Object.keys(CATEGORIAS).filter((c) => categorias?.includes(c));
  if (!elegidas.length) throw new BadRequest('Marca al menos una categoría');

  const repetidas = [];
  for (const categoria of elegidas) {
    const filas = await query(
      // Si ya estaba como niño en la otra categoría, lo sigue siendo.
      `INSERT INTO tiradores (categoria, nombre, infantil)
       VALUES ($1, $2::text, $3::boolean OR EXISTS (SELECT 1 FROM tiradores WHERE lower(nombre) = lower($2::text) AND infantil))
       ON CONFLICT DO NOTHING RETURNING id`,
      [categoria, limpio, infantil === true],
    );
    if (!filas.length) repetidas.push(CATEGORIAS[categoria]);
  }
  if (infantil === true) await marcar(limpio, true);
  if (repetidas.length === elegidas.length) {
    throw new BadRequest(`${limpio} ya estaba en ${repetidas.join(' y ')}`);
  }
  return { nombre: limpio, repetidas };
});

// Ser niño es de la persona: se aplica a todas sus categorías.
function marcar(nombre, infantil) {
  return query('UPDATE tiradores SET infantil = $2 WHERE lower(nombre) = lower($1)', [nombre, infantil]);
}

export const PATCH = handle(async ({ id, nombre, infantil }) => {
  if (typeof infantil === 'boolean') {
    const [tirador] = await query('SELECT nombre FROM tiradores WHERE id = $1', [id]);
    if (!tirador) throw new BadRequest('Ese tirador ya no existe', 404);
    await marcar(tirador.nombre, infantil);
    return;
  }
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
