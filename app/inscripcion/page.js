'use client';
import Cabecera from '@/components/Cabecera';
import { useRef, useState } from 'react';
import { enviar, useDatos } from '@/lib/client';
import { CATEGORIAS } from '@/lib/ranking';

export default function Inscripcion() {
  const { datos, error, recargar } = useDatos();
  const [nombre, setNombre] = useState('');
  const [marcadas, setMarcadas] = useState({ carabina: false, pistola: false });
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const campo = useRef(null);

  async function ejecutar(accion) {
    setOcupado(true);
    try {
      setAviso(await accion());
      await recargar();
    } catch (e) {
      setAviso({ error: e.message });
    } finally {
      setOcupado(false);
    }
  }

  function apuntar(event) {
    event.preventDefault();
    ejecutar(async () => {
      const categorias = Object.keys(marcadas).filter((c) => marcadas[c]);
      const res = await enviar('/api/tiradores', 'POST', { nombre, categorias });
      setNombre('');
      setMarcadas({ carabina: false, pistola: false });
      campo.current.focus();
      const ya = res.repetidas.length ? ` (ya estaba en ${res.repetidas.join(' y ')})` : '';
      return { ok: `${res.nombre} apuntado${ya}` };
    });
  }

  function renombrar(tirador) {
    const nuevo = window.prompt('Nombre completo:', tirador.nombre);
    if (nuevo === null) return;
    ejecutar(async () => {
      await enviar('/api/tiradores', 'PATCH', { id: tirador.id, nombre: nuevo });
      return { ok: 'Nombre cambiado' };
    });
  }

  function borrar(tirador) {
    const texto = `¿Borrar a ${tirador.nombre} de ${CATEGORIAS[tirador.categoria]}, con sus resultados?`;
    if (!window.confirm(texto)) return;
    ejecutar(async () => {
      await enviar('/api/tiradores', 'DELETE', { id: tirador.id });
      return { ok: `${tirador.nombre} borrado` };
    });
  }

  return (
    <main className="pagina">
      <Cabecera titulo="Inscripción" />
      <form onSubmit={apuntar} className="tarjeta glass">
        <input
          ref={campo}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Nombre y apellidos"
          maxLength={80}
          autoFocus
          required
        />
        <div className="casillas">
          {Object.entries(CATEGORIAS).map(([clave, titulo]) => (
            <label key={clave}>
              <input
                type="checkbox"
                checked={marcadas[clave]}
                onChange={(e) => setMarcadas({ ...marcadas, [clave]: e.target.checked })}
              />
              {titulo}
            </label>
          ))}
        </div>
        <button className="boton" disabled={ocupado}>Apuntar</button>
      </form>
      {aviso?.ok && <p className="ok">{aviso.ok}</p>}
      {aviso?.error && <p className="error">{aviso.error}</p>}
      {error && <p className="error">Sin conexión, reintentando…</p>}

      <div className="dos">
        {Object.entries(CATEGORIAS).map(([clave, titulo]) => {
          const lista = datos?.tiradores.filter((t) => t.categoria === clave) ?? [];
          return (
            <section key={clave}>
              <h2>{titulo} ({lista.length})</h2>
              <ul className="lista glass-flat">
                {lista.map((t) => (
                  <li key={t.id}>
                    <span>{t.nombre}</span>
                    <button className="icono" onClick={() => renombrar(t)} aria-label={`Editar ${t.nombre}`}>✏️</button>
                    <button className="icono" onClick={() => borrar(t)} aria-label={`Borrar ${t.nombre}`}>🗑️</button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
