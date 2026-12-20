// Identificador de cada tirador: el mismo en sus dos categorías, para el sorteo.
export const formatear = (numero) => (numero ? String(numero).padStart(2, '0') : '–');

// Separa "Pedro Girona (1)" en nombre y número.
export function separar(nombre) {
  const marca = nombre.match(/\((\d{1,3})\)/);
  const numero = marca ? Number(marca[1]) : null;
  if (!numero) return { nombre, numero: null };
  return { nombre: nombre.replace(marca[0], ' ').trim().replace(/\s+/g, ' '), numero };
}

// Pone número a quien no lo tenga: el que lleve entre paréntesis o el siguiente libre.
// El contador guarda el último número dado, para que no se repitan durante una tirada.
export async function asignar(query) {
  const filas = await query('SELECT id, nombre, numero FROM tiradores ORDER BY id');
  const sinNumero = filas.filter((f) => !f.numero);
  if (!sinNumero.length) return;

  const porPersona = new Map();
  const usados = new Set();
  const anotar = (nombre, numero) => {
    porPersona.set(nombre.toLowerCase(), numero);
    usados.add(numero);
  };
  for (const f of filas) if (f.numero) anotar(f.nombre, f.numero);

  // Primero los que ya traen número, para no dárselo a otro.
  for (const f of sinNumero) {
    const { nombre, numero } = separar(f.nombre);
    const propio = porPersona.get(nombre.toLowerCase());
    if (!propio && numero && !usados.has(numero)) anotar(nombre, numero);
  }

  let ultimo = Math.max(0, ...usados);
  for (const f of sinNumero) {
    const limpio = separar(f.nombre);
    const clave = limpio.nombre.toLowerCase();
    if (!porPersona.has(clave)) anotar(limpio.nombre, ++ultimo);
    const numero = porPersona.get(clave);
    // Si el paréntesis no coincide con el número dado, se deja el nombre como está.
    const nombre = !limpio.numero || limpio.numero === numero ? limpio.nombre : f.nombre;
    await query('UPDATE tiradores SET nombre = $2, numero = $3 WHERE id = $1 AND numero IS NULL', [f.id, nombre, numero]);
  }

  await query(
    `INSERT INTO config (clave, valor) VALUES ('ultimo_numero', $1)
     ON CONFLICT (clave) DO UPDATE SET valor = GREATEST(config.valor, EXCLUDED.valor)`,
    [ultimo],
  );
}
