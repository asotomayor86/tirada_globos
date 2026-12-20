export const CATEGORIAS = { carabina: 'Carabina', pistola: 'Pistola' };

// Ordena una categoría (los niños tienen su propia clasificación). Gana quien suma más globos; a igualdad, quien hizo más
// en la última serie, luego en la anterior, etc. Si todo coincide, comparten puesto.
export function clasificar(tiradores, categoria, numSeries, infantil = false) {
  const filas = tiradores
    .filter((t) => t.categoria === categoria && Boolean(t.infantil) === infantil)
    .map((t) => {
      const series = Array.from({ length: numSeries }, (_, i) => t.series[i + 1] ?? null);
      return {
        ...t,
        series,
        total: series.reduce((sum, v) => sum + (v ?? 0), 0),
        tiradas: series.filter((v) => v !== null).length,
      };
    });

  const comparar = (a, b) => {
    // Quien aún no ha tirado va al final.
    if (!a.tiradas !== !b.tiradas) return a.tiradas ? -1 : 1;
    if (a.total !== b.total) return b.total - a.total;
    for (let i = numSeries - 1; i >= 0; i--) {
      const diff = (b.series[i] ?? 0) - (a.series[i] ?? 0);
      if (diff) return diff;
    }
    return 0;
  };

  filas.sort((a, b) => comparar(a, b) || a.nombre.localeCompare(b.nombre, 'es'));
  filas.forEach((fila, i) => {
    if (!fila.tiradas) fila.puesto = null;
    else fila.puesto = i > 0 && comparar(filas[i - 1], fila) === 0 ? filas[i - 1].puesto : i + 1;
  });
  return filas;
}
