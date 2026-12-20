'use client';
import Cabecera from '@/components/Cabecera';
import { notFound, useParams } from 'next/navigation';
import { useState } from 'react';
import { enviar, useDatos } from '@/lib/client';
import { CATEGORIAS } from '@/lib/ranking';
import { formatear } from '@/lib/numeros';

const plano = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export default function Arbitro() {
  const { categoria } = useParams();
  const { datos, error, recargar } = useDatos();
  const [buscar, setBuscar] = useState('');
  const [abierto, setAbierto] = useState(null);
  const [aviso, setAviso] = useState('');
  if (!Object.hasOwn(CATEGORIAS, categoria)) notFound();

  const lista = (datos?.tiradores ?? []).filter(
    (t) => t.categoria === categoria && plano(`${formatear(t.numero)} ${t.nombre}`).includes(plano(buscar.trim())),
  );
  const numSeries = datos?.config.series ?? 0;
  const elegido = datos?.tiradores.find((t) => t.id === abierto);

  return (
    <main className="pagina estrecha">
      <Cabecera titulo={CATEGORIAS[categoria]} antetitulo="Árbitro" />
      {error && <p className="error">Sin conexión, reintentando…</p>}
      {aviso && <p className="ok">{aviso}</p>}

      {elegido ? (
        <Ficha
          key={elegido.id}
          tirador={elegido}
          numSeries={numSeries}
          volver={() => setAbierto(null)}
          guardado={async () => {
            await recargar();
            setAviso(`Guardado: ${elegido.nombre}`);
            setAbierto(null);
            setBuscar('');
          }}
        />
      ) : (
        <>
          <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar por nombre o número…" />
          {!datos && <p>Cargando…</p>}
          {datos && !lista.length && <p>No hay tiradores.</p>}
          <ul className="lista glass-flat">
            {lista.map((t) => {
              const valores = Array.from({ length: numSeries }, (_, i) => t.series[i + 1] ?? '–');
              return (
                <li key={t.id}>
                  <button className="fila" onClick={() => { setAbierto(t.id); setAviso(''); }}>
                    <span>
                      <b className="numero">{formatear(t.numero)}</b>
                      {t.nombre} {t.infantil && <em className="chip activo">Niño</em>}
                    </span>
                    <small>{valores.join(' · ')}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </main>
  );
}

function Ficha({ tirador, numSeries, volver, guardado }) {
  // Solo se guardan las casillas que toca el árbitro; el resto sigue al servidor.
  const [cambios, setCambios] = useState({});
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const numeros = Array.from({ length: numSeries }, (_, i) => i + 1);
  const valor = (n) => cambios[n] ?? String(tirador.series[n] ?? '');
  const total = numeros.reduce((sum, n) => sum + Number(valor(n)), 0);

  async function guardar(event) {
    event.preventDefault();
    setOcupado(true);
    setError('');
    try {
      const series = Object.fromEntries(
        Object.entries(cambios).map(([n, v]) => [n, v === '' ? null : Number(v)]),
      );
      await enviar('/api/series', 'PUT', { id: tirador.id, series });
      await guardado();
    } catch (e) {
      setError(e.message);
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={guardar} className="tarjeta glass">
      <h2><b className="numero">{formatear(tirador.numero)}</b>{tirador.nombre}</h2>
      {numeros.map((n) => (
        <label key={n} className="serie">
          Serie {n}
          <input
            inputMode="numeric"
            pattern="[0-9]{0,3}"
            maxLength={3}
            value={valor(n)}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setCambios({ ...cambios, [n]: e.target.value.replace(/\D/g, '') })}
          />
        </label>
      ))}
      <p className="total">Total: {total}</p>
      {error && <p className="error">{error}</p>}
      <button className="boton" disabled={ocupado || !Object.keys(cambios).length}>Guardar</button>
      <button type="button" className="boton secundario" onClick={volver}>Volver sin guardar</button>
    </form>
  );
}
