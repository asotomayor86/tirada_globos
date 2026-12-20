'use client';
import { useEffect, useState } from 'react';
import VolverInicio from '@/components/VolverInicio';
import { useDatos } from '@/lib/client';
import { CATEGORIAS, clasificar } from '@/lib/ranking';

const ORDEN = [
  { categoria: 'carabina', infantil: false },
  { categoria: 'pistola', infantil: false },
  { categoria: 'carabina', infantil: true },
  { categoria: 'pistola', infantil: true },
];

export default function Television() {
  const { datos, error } = useDatos();
  const [turno, setTurno] = useState(0);
  const segundos = datos?.config.segundos ?? 10;

  useEffect(() => {
    const timer = setInterval(() => setTurno((t) => t + 1), segundos * 1000);
    return () => clearInterval(timer);
  }, [segundos]);

  // Evita que la pantalla se apague mientras se muestran los podios.
  useEffect(() => {
    let bloqueo;
    const pedir = () => {
      if (document.visibilityState === 'visible') {
        navigator.wakeLock?.request('screen').then((b) => (bloqueo = b)).catch(() => {});
      }
    };
    pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      document.removeEventListener('visibilitychange', pedir);
      bloqueo?.release();
    };
  }, []);

  const todos = ORDEN.map((grupo) => ({
    ...grupo,
    podio: datos
      ? clasificar(datos.tiradores, grupo.categoria, datos.config.series, grupo.infantil)
          .filter((f) => f.tiradas)
          .slice(0, 3)
      : [],
  }));
  // Los podios de niños solo entran en el carrusel cuando alguno ha tirado.
  const grupos = todos.filter((g) => !g.infantil || g.podio.length);
  const { categoria, infantil, podio } = grupos[turno % grupos.length];

  return (
    <main className="tv" onDoubleClick={() => document.documentElement.requestFullscreen?.()}>
      <VolverInicio />
      <h1 className="heat">
        {CATEGORIAS[categoria]}
        {infantil && ' · Niños'}
      </h1>
      <div className="podio" key={`${categoria}-${infantil}`}>
        {/* Colocación clásica: segundo, primero, tercero */}
        {[1, 0, 2].map((i) => {
          const f = podio[i];
          return (
            <div key={i} className={`escalon hueco${i + 1}`}>
              <div className={f?.nombre.length > 24 ? 'quien largo' : 'quien'}>{f?.nombre ?? '—'}</div>
              <div className={`bloque p${f?.puesto ?? i + 1}`}>
                <div className="puesto">{f?.puesto ?? i + 1}º</div>
                <div className="globos">{f?.total ?? ''}</div>
              </div>
            </div>
          );
        })}
      </div>
      {error && <div className="sin-conexion">Sin conexión, reintentando…</div>}
    </main>
  );
}
