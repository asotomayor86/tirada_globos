'use client';
import { useState } from 'react';
import { aCsv, deCsv } from '@/lib/csv';
import { enviar } from '@/lib/client';

async function descargar(nombre) {
  const res = await fetch('/api/datos', { cache: 'no-store' });
  if (!res.ok) throw new Error('No se han podido leer los datos');
  const datos = await res.json();
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([aCsv(datos)], { type: 'text/csv;charset=utf-8' }));
  const ahora = new Date().toLocaleString('sv').replace(' ', '_').replaceAll(':', '-');
  enlace.download = `${nombre}_${ahora}.csv`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  return datos.tiradores.length;
}

// Excel a veces guarda el CSV sin UTF-8: en ese caso se lee como Windows.
async function leer(archivo) {
  const bytes = await archivo.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

export default function Respaldo({ alImportar }) {
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function ejecutar(accion) {
    setOcupado(true);
    setAviso(null);
    try {
      const mensaje = await accion();
      if (mensaje) setAviso({ ok: mensaje });
    } catch (e) {
      setAviso({ error: e.message });
    } finally {
      setOcupado(false);
    }
  }

  function importar(event) {
    const [archivo] = event.target.files;
    event.target.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;
    ejecutar(async () => {
      const copia = deCsv(await leer(archivo));
      const texto = `Se van a SUSTITUIR todos los tiradores y resultados por las ${copia.filas.length} inscripciones de "${archivo.name}". Antes se descargará una copia de lo que hay ahora. ¿Seguir?`;
      if (!window.confirm(texto)) return null;
      await descargar('antes_de_importar');
      const { total } = await enviar('/api/respaldo', 'POST', copia);
      await alImportar();
      return `Importadas ${total} inscripciones`;
    });
  }

  return (
    <section className="tarjeta glass">
      <h2>Copia de seguridad</h2>
      <button
        type="button"
        className="boton"
        disabled={ocupado}
        onClick={() => ejecutar(async () => `Descargadas ${await descargar('tirada_globos')} inscripciones`)}
      >
        Descargar CSV
      </button>
      <p>Importar un CSV sustituye todos los tiradores y resultados actuales.</p>
      <label className="boton secundario archivo">
        Importar CSV…
        <input type="file" accept=".csv,text/csv" disabled={ocupado} onChange={importar} />
      </label>
      {aviso?.ok && <p className="ok">{aviso.ok}</p>}
      {aviso?.error && <p className="error">{aviso.error}</p>}
    </section>
  );
}
