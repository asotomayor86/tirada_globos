import { query } from '@/lib/db';
import { handle } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  const [tiradores, series, config] = await Promise.all([
    query('SELECT id, categoria, nombre, infantil, numero FROM tiradores ORDER BY lower(nombre)'),
    query('SELECT tirador_id, serie, globos FROM series'),
    query('SELECT clave, valor FROM config'),
  ]);
  const porId = new Map(tiradores.map((t) => [t.id, { ...t, series: {} }]));
  for (const s of series) {
    const tirador = porId.get(s.tirador_id);
    if (tirador) tirador.series[s.serie] = s.globos;
  }
  return {
    config: { series: 4, segundos: 10, ...Object.fromEntries(config.map((c) => [c.clave, c.valor])) },
    tiradores: [...porId.values()],
  };
}, { write: false });
