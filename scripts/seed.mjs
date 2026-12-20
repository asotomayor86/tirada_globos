// Datos de ejemplo para probar en local. Necesita `npm run dev` en marcha.
// Solo escribe en localhost y no borra ni cambia lo que ya haya.
const BASE = `http://localhost:${process.env.PORT || 3000}`;

// nombre, globos en carabina, globos en pistola (null = no participa; [] = aún no ha tirado)
const EJEMPLOS = [
  ['María del Carmen Fernández Rodríguez', [18, 17, 19, 20], [14, 15, 13, 16]],
  ['José Antonio García López', [19, 18, 17, 18], null],
  ['Lucía Martínez Soler', [16, 18, 17, 19], [17, 18, 19, 18]],
  ['Francisco Javier Sánchez Villanueva', [15, 16, 14, 17], [18, 16, 17, 19]],
  ['Ana Pérez Ruiz', [17, 15, 18, 16], [12, 14, 15, 13]],
  ['Pedro Gómez Alcaraz', null, [16, 17, 18, 19]],
  ['Carmen Nicolás Hernández', [13, 15, 16, 14], [15, 13, 14, 16]],
  ['Antonio Belmonte Ros', [14, 12, 15], [13, 15, 12]],
  ['Isabel Cánovas Pardo', [16, 14], null],
  ['Juan Miguel Meseguer Tomás', [11, 13, 12, 14], [10, 12, 11, 13]],
  ['Rosario Pina Egea', null, [15, 14]],
  ['David Lorente Marín', [12], []],
  ['Elena Vidal Castaño', [], []],
  ['Manuel Hurtado Gil', [], null],
];

// Niños de ejemplo: [nombre, carabina, pistola]
const NINOS = [
  ['Hugo Martínez Soler', [9, 11, 10, 12], [7, 8, 9, 8]],
  ['Sofía Pérez Cano', [10, 10, 12, 11], null],
  ['Martín García Ruiz', [8, 9, 7, 10], [9, 9, 10, 11]],
  ['Vega Sánchez Mora', [11, 12], [6, 8]],
];

async function enviar(ruta, method, body) {
  const res = await fetch(BASE + ruta, {
    method,
    headers: { 'x-pin': encodeURIComponent(process.env.APP_PIN || '') },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error);
}

async function datos() {
  const res = await fetch(`${BASE}/api/datos`).catch(() => {
    throw new Error(`No responde ${BASE}. Arranca antes la aplicación con: npm run dev`);
  });
  return (await res.json()).tiradores;
}

const clave = (categoria, nombre) => `${categoria}|${nombre.toLowerCase()}`;
const antes = new Set((await datos()).map((t) => clave(t.categoria, t.nombre)));
const nuevos = new Map();

for (const [nombre, carabina, pistola, infantil = false] of [...EJEMPLOS, ...NINOS.map((n) => [...n, true])]) {
  for (const [categoria, globos] of Object.entries({ carabina, pistola })) {
    if (!globos || antes.has(clave(categoria, nombre))) continue;
    await enviar('/api/tiradores', 'POST', { nombre, categorias: [categoria], infantil });
    nuevos.set(clave(categoria, nombre), globos);
  }
}

for (const t of await datos()) {
  const globos = nuevos.get(clave(t.categoria, t.nombre));
  if (globos?.length) {
    const series = Object.fromEntries(globos.map((g, i) => [i + 1, g]));
    await enviar('/api/series', 'PUT', { id: t.id, series });
  }
}

console.log(`Añadidas ${nuevos.size} inscripciones de ejemplo.`);
