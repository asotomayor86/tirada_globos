import { query, transaction } from '@/lib/db';
import { BadRequest, handle, integer } from '@/lib/api';
import { asignar } from '@/lib/numeros';
import { CATEGORIAS } from '@/lib/ranking';

// Comprueba el archivo entero antes de tocar nada.
function revisar(filas, series) {
  if (!Array.isArray(filas) || !filas.length || filas.length > 2000) {
    throw new BadRequest('El archivo está vacío o es demasiado grande');
  }
  const inscripciones = new Set();
  const numeroDe = new Map();
  const duenoDe = new Map();
  return filas.map((f, i) => {
    const donde = `Fila ${i + 2}`;
    const nombre = String(f.nombre ?? '').trim().replace(/\s+/g, ' ');
    if (!nombre || nombre.length > 80) throw new BadRequest(`${donde}: falta el nombre o es muy largo`);
    if (!Object.hasOwn(CATEGORIAS, f.categoria)) throw new BadRequest(`${donde}: la categoría debe ser carabina o pistola`);

    const persona = nombre.toLowerCase();
    const inscripcion = `${f.categoria}|${persona}`;
    if (inscripciones.has(inscripcion)) throw new BadRequest(`${donde}: ${nombre} está repetido`);
    inscripciones.add(inscripcion);

    const numero = f.numero === null ? null : integer(f.numero, 1, 999, `${donde}, número`);
    if (numero !== null) {
      if ((numeroDe.get(persona) ?? numero) !== numero) throw new BadRequest(`${donde}: ${nombre} tiene dos números`);
      if ((duenoDe.get(numero) ?? persona) !== persona) throw new BadRequest(`${donde}: el número ${numero} está repetido`);
      numeroDe.set(persona, numero);
      duenoDe.set(numero, persona);
    }

    const globos = Array.from({ length: series }, (_, n) => {
      const v = f.series?.[n] ?? null;
      return v === null ? null : integer(v, 0, 999, `${donde}, serie ${n + 1}`);
    });
    return { nombre, categoria: f.categoria, infantil: f.infantil === true, numero, globos };
  });
}

// Sustituye todos los tiradores y resultados por los del archivo.
export const POST = handle(async ({ filas, series }) => {
  integer(series, 1, 20, 'Número de series');
  const datos = revisar(filas, series);
  const tiradores = JSON.stringify(datos);
  const resultados = JSON.stringify(
    datos.flatMap((t) =>
      t.globos.flatMap((globos, i) =>
        globos === null ? [] : [{ categoria: t.categoria, nombre: t.nombre, serie: i + 1, globos }],
      ),
    ),
  );
  const ultimo = Math.max(0, ...datos.map((t) => t.numero ?? 0));
  const guardar = 'INSERT INTO config (clave, valor) VALUES ($1, $2) ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor';

  // Todo o nada: si algo falla, los datos quedan como estaban.
  await transaction([
    ['DELETE FROM tiradores'],
    [
      `INSERT INTO tiradores (categoria, nombre, infantil, numero)
       SELECT categoria, nombre, infantil, numero
       FROM json_to_recordset($1::json) AS t(categoria text, nombre text, infantil boolean, numero integer)`,
      [tiradores],
    ],
    [
      `INSERT INTO series (tirador_id, serie, globos)
       SELECT t.id, r.serie, r.globos
       FROM json_to_recordset($1::json) AS r(categoria text, nombre text, serie integer, globos integer)
       JOIN tiradores t ON t.categoria = r.categoria AND lower(t.nombre) = lower(r.nombre)`,
      [resultados],
    ],
    [guardar, ['series', series]],
    [guardar, ['ultimo_numero', ultimo]],
  ]);
  await asignar(query);
  return { total: datos.length };
});
