'use client';
import Cabecera from '@/components/Cabecera';
import Respaldo from '@/components/Respaldo';
import { useState } from 'react';
import { enviar, useDatos } from '@/lib/client';

export default function Configuracion() {
  const { datos, recargar } = useDatos();
  const [cambios, setCambios] = useState({});
  const [confirmar, setConfirmar] = useState('');
  const [aviso, setAviso] = useState(null);

  if (!datos) return <main className="pagina estrecha">Cargando…</main>;
  const valor = (clave) => cambios[clave] ?? datos.config[clave];

  async function ejecutar(accion, mensaje) {
    try {
      await accion();
      await recargar();
      setAviso({ ok: mensaje });
    } catch (e) {
      setAviso({ error: e.message });
    }
  }

  return (
    <main className="pagina estrecha">
      <Cabecera titulo="Ajustes" antetitulo="Configuración" />
      {aviso?.ok && <p className="ok">{aviso.ok}</p>}
      {aviso?.error && <p className="error">{aviso.error}</p>}

      <form
        className="tarjeta glass"
        onSubmit={(e) => {
          e.preventDefault();
          ejecutar(
            () => enviar('/api/config', 'PUT', { series: Number(valor('series')), segundos: Number(valor('segundos')) }),
            'Configuración guardada',
          );
        }}
      >
        <label className="serie">
          Número de series
          <input type="number" min={1} max={20} required value={valor('series')}
            onChange={(e) => setCambios({ ...cambios, series: e.target.value })} />
        </label>
        <label className="serie">
          Segundos por podio en la TV
          <input type="number" min={3} max={120} required value={valor('segundos')}
            onChange={(e) => setCambios({ ...cambios, segundos: e.target.value })} />
        </label>
        <button className="boton">Guardar</button>
      </form>

      <Respaldo alImportar={async () => { setCambios({}); await recargar(); }} />

      <form
        className="tarjeta glass"
        onSubmit={(e) => {
          e.preventDefault();
          ejecutar(async () => {
            await enviar('/api/config', 'DELETE', { confirmar });
            setConfirmar('');
          }, 'Todos los tiradores y resultados borrados');
        }}
      >
        <h2>Empezar una tirada nueva</h2>
        <p>Borra todos los tiradores y resultados. No se puede deshacer.</p>
        <input value={confirmar} onChange={(e) => setConfirmar(e.target.value)} placeholder="Escribe BORRAR" />
        <button className="boton peligro" disabled={confirmar !== 'BORRAR'}>Borrar todo</button>
      </form>
    </main>
  );
}
