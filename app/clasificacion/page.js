'use client';
import VolverInicio from '@/components/VolverInicio';
import { useDatos } from '@/lib/client';
import { CATEGORIAS, clasificar } from '@/lib/ranking';

export default function Clasificacion() {
  const { datos, error } = useDatos();
  return (
    <main className="clasificacion">
      {error && <div className="sin-conexion">Sin conexión, reintentando…</div>}
      <header>
        <VolverInicio />
        <span className="eyebrow">Clasificación · Tirada de globos</span>
      </header>
      <div className="columnas">
        {['pistola', 'carabina'].map((categoria) => (
          <section key={categoria} className="glass-flat">
            <h2>{CATEGORIAS[categoria]}</h2>
            <div className="scroll">
              {datos && <Tabla datos={datos} categoria={categoria} />}
            </div>
            {datos?.tiradores.some((t) => t.categoria === categoria && t.infantil) && (
              <>
                <h3>Niños</h3>
                <div className="scroll ninos">
                  <Tabla datos={datos} categoria={categoria} infantil />
                </div>
              </>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}

function Tabla({ datos, categoria, infantil }) {
  const numSeries = datos.config.series;
  return (
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th className="nombre">Tirador</th>
          {Array.from({ length: numSeries }, (_, i) => <th key={i}>S{i + 1}</th>)}
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        {clasificar(datos.tiradores, categoria, numSeries, infantil).map((f) => (
          <tr key={f.id} className={f.puesto && f.puesto <= 3 ? `p${f.puesto}` : ''}>
            <td>{f.puesto ?? '–'}</td>
            <td className="nombre">{f.nombre}</td>
            {f.series.map((v, i) => <td key={i}>{v ?? ''}</td>)}
            <td className="suma">{f.tiradas ? f.total : ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
