import { query } from '@/lib/db';
import { BadRequest, handle } from '@/lib/api';
import { CATEGORIAS } from '@/lib/ranking';
import { separar } from '@/lib/numeros';

function limpiar(nombre) {
  const limpio = String(nombre ?? '').trim().replace(/\s+/g, ' ');
  if (!limpio || limpio.length > 80) throw new BadRequest('Escribe el nombre completo (máx. 80 letras)');
  return limpio;
}

export const POST = handle(async ({ nombre, categorias, infantil }) => {
  const escrito = separar(limpiar(nombre));
  const limpio = limpiar(escrito.nombre);
  const elegidas = Object.keys(CATEGORIAS).filter((c) => categorias?.includes(c));
  if (!elegidas.length) throw new BadRequest('Marca al menos una categoría');

  const numero = await numeroDe(limpio, escrito.numero);
  const repetidas = [];
  for (const categoria of elegidas) {
    const filas = await query(
      // Si ya estaba como niño en la otra categoría, lo sigue siendo.
      `INSERT INTO tiradores (categoria, nombre, infantil, numero)
       VALUES ($1, $2::text, $3::boolean OR EXISTS (SELECT 1 FROM tiradores WHERE lower(nombre) = lower($2::text) AND infantil), $4::integer)
       ON CONFLICT DO NOTHING RETURNING id`,
      [categoria, limpio, infantil === true, numero],
    );
    if (!filas.length) repetidas.push(CATEGORIAS[categoria]);
  }
  if (infantil === true) await marcar(limpio, true);
  if (repetidas.length === elegidas.length) {
    throw new BadRequest(`${limpio} ya estaba en ${repetidas.join(' y ')}`);
  }
  return { nombre: limpio, numero, repetidas };
});

// El que ya tenga la persona; si es nueva, el siguiente. "escrito" es el puesto entre paréntesis.
async function numeroDe(nombre, escrito) {
  const [ya] = await query('SELECT numero FROM tiradores WHERE lower(nombre) = lower($1) AND numero IS NOT NULL LIMIT 1', [nombre]);
  if (ya) return ya.numero;
  if (escrito) {
    const [otro] = await query('SELECT nombre FROM tiradores WHERE numero = $1 LIMIT 1', [escrito]);
    if (otro) throw new BadRequest(`El número ${escrito} ya es de ${otro.nombre}`);
  }
  // Se incrementa en una sola sentencia: dos terminales a la vez no reciben el mismo.
  const [{ valor }] = await query(
    `INSERT INTO config (clave, valor) VALUES ('ultimo_numero', $1::integer)
     ON CONFLICT (clave) DO UPDATE SET valor = ${escrito ? 'GREATEST(config.valor, $1::integer)' : 'config.valor + 1'}
     RETURNING valor`,
    [escrito ?? 1],
  );
  return escrito ?? valor;
}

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
