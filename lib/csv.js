// Copia de seguridad en CSV. Se usa ";" y marca UTF-8 para que Excel en español lo abra bien.
const FIJAS = ['numero', 'nombre', 'categoria', 'nino'];

function celda(valor) {
  let texto = String(valor ?? '');
  // Que Excel no ejecute como fórmula un nombre que empiece por estos signos.
  if (/^[=+\-@]/.test(texto)) texto = `'${texto}`;
  return /[";,\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

export function aCsv({ config, tiradores }) {
  const series = Array.from({ length: config.series }, (_, i) => i + 1);
  const filas = [...tiradores]
    .sort((a, b) => (a.numero ?? 0) - (b.numero ?? 0) || a.categoria.localeCompare(b.categoria))
    .map((t) => [t.numero, t.nombre, t.categoria, t.infantil ? 'si' : 'no', ...series.map((n) => t.series[n])]);
  return '\uFEFF' + [[...FIJAS, ...series.map((n) => `serie${n}`)], ...filas]
    .map((fila) => fila.map(celda).join(';'))
    .join('\r\n') + '\r\n';
}

// Divide el texto en filas y celdas, respetando las comillas.
function trocear(texto, separador) {
  const filas = [[]];
  let actual = '';
  let comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c !== '"') actual += c;
      else if (texto[i + 1] === '"') actual += texto[++i];
      else comillas = false;
    } else if (c === '"' && !actual) comillas = true;
    else if (c === separador) { filas.at(-1).push(actual); actual = ''; }
    else if (c === '\n') { filas.at(-1).push(actual); actual = ''; filas.push([]); }
    else if (c !== '\r') actual += c;
  }
  filas.at(-1).push(actual);
  return filas.filter((f) => f.some((v) => v.trim()));
}

export function deCsv(texto) {
  const limpio = texto.replace(/^\uFEFF/, '');
  const separador = limpio.split('\n')[0].includes(';') ? ';' : ',';
  const [cabecera, ...filas] = trocear(limpio, separador);
  const columnas = (cabecera ?? []).map((c) => c.trim().toLowerCase());
  if (!FIJAS.every((c) => columnas.includes(c))) {
    throw new Error('El archivo no es una copia de esta aplicación (faltan columnas)');
  }
  let series = 0;
  while (columnas.includes(`serie${series + 1}`)) series++;
  if (!series) throw new Error('El archivo no tiene columnas de series');

  return {
    series,
    filas: filas.map((fila, i) => {
      const valor = (columna) => (fila[columnas.indexOf(columna)] ?? '').trim();
      const entero = (columna) => {
        const v = valor(columna);
        if (v && !/^\d+$/.test(v)) throw new Error(`Fila ${i + 2}: "${v}" no es un número en ${columna}`);
        return v ? Number(v) : null;
      };
      return {
        numero: entero('numero'),
        nombre: valor('nombre').replace(/^'(?=[=+\-@])/, ''),
        categoria: valor('categoria').toLowerCase(),
        infantil: ['si', 'sí'].includes(valor('nino').toLowerCase()),
        series: Array.from({ length: series }, (_, n) => entero(`serie${n + 1}`)),
      };
    }),
  };
}
