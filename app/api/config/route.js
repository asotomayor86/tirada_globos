import { query } from '@/lib/db';
import { BadRequest, handle, integer } from '@/lib/api';

export const PUT = handle(async ({ series, segundos }) => {
  const valores = [
    ['series', integer(series, 1, 20, 'Número de series')],
    ['segundos', integer(segundos, 3, 120, 'Segundos por podio')],
  ];
  for (const [clave, valor] of valores) {
    await query(
      'INSERT INTO config (clave, valor) VALUES ($1, $2) ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor',
      [clave, valor],
    );
  }
});

// Borra todos los tiradores y resultados.
export const DELETE = handle(async ({ confirmar }) => {
  if (confirmar !== 'BORRAR') throw new BadRequest('Escribe BORRAR para confirmar');
  await query('DELETE FROM tiradores');
  // La siguiente tirada vuelve a numerar desde el 01.
  await query("DELETE FROM config WHERE clave = 'ultimo_numero'");
});
