import { query } from '@/lib/db';
import { BadRequest, handle, integer } from '@/lib/api';

// Guarda solo las series enviadas; globos = null borra esa serie.
export const PUT = handle(async ({ id, series }) => {
  integer(id, 1, 2_147_483_647, 'Tirador');
  const cambios = Object.entries(series ?? {}).map(([serie, globos]) => [
    integer(Number(serie), 1, 20, 'Serie'),
    globos === null ? null : integer(globos, 0, 999, 'Globos'),
  ]);
  const existe = await query('SELECT 1 FROM tiradores WHERE id = $1', [id]);
  if (!existe.length) throw new BadRequest('Ese tirador ya no existe', 404);

  for (const [serie, globos] of cambios) {
    if (globos === null) {
      await query('DELETE FROM series WHERE tirador_id = $1 AND serie = $2', [id, serie]);
    } else {
      await query(
        `INSERT INTO series (tirador_id, serie, globos) VALUES ($1, $2, $3)
         ON CONFLICT (tirador_id, serie) DO UPDATE SET globos = EXCLUDED.globos`,
        [id, serie, globos],
      );
    }
  }
});
